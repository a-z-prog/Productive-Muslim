import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, type User } from '../firebase';
import {
  DailyLog,
  MonthlyPlan,
  TargetPerson,
  TrackerSchema,
  UserProfile,
} from '../types/report';
import {
  createEmptyDailyLog,
  createEmptyMonthlyPlan,
  isPlaceholderProfileName,
} from './storage';

function sanitizeForFirestore<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

function safeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `id_${Date.now()}`;
}

export function getFirebaseUserDisplayName(user: User): string {
  const direct =
    typeof user.displayName === 'string' ? user.displayName.trim() : '';
  if (direct && !isPlaceholderProfileName(direct)) return direct;
  if (Array.isArray(user.providerData)) {
    for (const p of user.providerData) {
      const pName =
        typeof p?.displayName === 'string' ? p.displayName.trim() : '';
      if (pName && !isPlaceholderProfileName(pName)) return pName;
    }
  }
  return '';
}

export async function ensureUserDoc(
  user: User,
  fallbackProfile: UserProfile
): Promise<UserProfile> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;

  const authDisplayName = getFirebaseUserDisplayName(user);
  const emailPrefix = user.email ? user.email.split('@')[0].trim() : '';
  const cleanFallbackName = !isPlaceholderProfileName(fallbackProfile.name)
    ? fallbackProfile.name.trim()
    : '';
  const defaultResolvedName =
    authDisplayName || cleanFallbackName || emailPrefix || '';

  let resolvedProfile: UserProfile = {
    name: defaultResolvedName,
    language: fallbackProfile.language,
    branch: fallbackProfile.branch || '',
    thana: fallbackProfile.thana || '',
  };

  const userRef = doc(db, 'users', uid);
  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  try {
    if (snap.exists()) {
      const data = snap.data();
      const storedName =
        typeof data.displayName === 'string' ? data.displayName.trim() : '';
      const shouldReplaceWithAuthName =
        Boolean(authDisplayName) &&
        (isPlaceholderProfileName(storedName) ||
          (emailPrefix !== '' && storedName === emailPrefix));

      const finalName = shouldReplaceWithAuthName
        ? authDisplayName
        : !isPlaceholderProfileName(storedName)
        ? storedName
        : defaultResolvedName;

      const allowedKeys = new Set([
        'ownerId',
        'displayName',
        'language',
        'branch',
        'thana',
        'createdAt',
        'updatedAt',
      ]);
      const hasExtraKeys = Object.keys(data).some((k) => !allowedKeys.has(k));
      const isLegacyShape =
        !data.createdAt || data.ownerId !== uid || hasExtraKeys;

      if (isLegacyShape) {
        await setDoc(userRef, {
          ownerId: uid,
          displayName: String(finalName || '').slice(0, 120),
          language: data.language === 'en' ? 'en' : fallbackProfile.language,
          branch:
            typeof data.branch === 'string'
              ? data.branch.slice(0, 120)
              : String(fallbackProfile.branch || '').slice(0, 120),
          thana:
            typeof data.thana === 'string'
              ? data.thana.slice(0, 120)
              : String(fallbackProfile.thana || '').slice(0, 120),
          createdAt: data.createdAt || serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (finalName && finalName !== storedName) {
        await updateDoc(userRef, {
          displayName: finalName.slice(0, 120),
          updatedAt: serverTimestamp(),
        });
      }

      resolvedProfile = {
        name: finalName,
        language: data.language === 'en' ? 'en' : 'bn',
        branch:
          typeof data.branch === 'string'
            ? data.branch
            : fallbackProfile.branch || '',
        thana:
          typeof data.thana === 'string'
            ? data.thana
            : fallbackProfile.thana || '',
      };
    } else {
      await setDoc(userRef, {
        ownerId: uid,
        displayName: String(resolvedProfile.name || '').slice(0, 120),
        language: resolvedProfile.language,
        branch: String(resolvedProfile.branch || '').slice(0, 120),
        thana: String(resolvedProfile.thana || '').slice(0, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      snap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      userPath
    );
  }

  try {
    await setDoc(doc(db, 'users', uid, 'private', 'info'), {
      ownerId: uid,
      email: String(user.email || '').slice(0, 254),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }

  return resolvedProfile;
}

export async function loadUserWorkspaceFromFirestore(uid: string): Promise<{
  hasRemoteData: boolean;
  schema: TrackerSchema | null;
  logs: Record<string, DailyLog>;
  plans: Record<string, MonthlyPlan>;
  iyanatDates: Record<string, string>;
  peopleTargets: TargetPerson[];
}> {
  let schema: TrackerSchema | null = null;
  const logs: Record<string, DailyLog> = {};
  const plans: Record<string, MonthlyPlan> = {};
  const iyanatDates: Record<string, string> = {};
  const peopleTargets: TargetPerson[] = [];

  try {
    const settingsSnap = await getDoc(doc(db, 'users', uid, 'settings', 'tracker'));
    if (settingsSnap.exists()) {
      const data = settingsSnap.data();
      if (data.schema) {
        schema = data.schema as TrackerSchema;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/settings/tracker`);
  }

  try {
    const logsQ = query(
      collection(db, 'users', uid, 'dailyLogs'),
      where('ownerId', '==', uid),
      limit(400)
    );
    const logsSnap = await getDocs(logsQ);
    logsSnap.forEach((d) => {
      const data = d.data();
      const dateStr = typeof data.date === 'string' ? data.date : d.id;
      const base = createEmptyDailyLog(dateStr);
      const values = (data.values || {}) as Record<string, number>;
      const checks = (data.checks || {}) as Record<string, boolean>;
      logs[dateStr] = {
        ...base,
        date: dateStr,
        prayers: { ...base.prayers, ...(data.prayers || {}) },
        prayerDetails: data.prayerDetails || {},
        values,
        checks,
        customTasks: checks,
        quranStudy: values.quranStudy ?? 0,
        quranMemorize: values.quranMemorize ?? 0,
        quranDars: values.quranDars ?? 0,
        hadithStudy: values.hadithStudy ?? 0,
        hadithMemorize: values.hadithMemorize ?? 0,
        tahajjudRakaat: values.tahajjudRakaat ?? 0,
        islamicBookPages: values.islamicBookPages ?? 0,
        masnunDua: values.masnunDua ?? 0,
        istighfarCount: values.istighfarCount ?? 0,
        dawahCount: values.dawahCount ?? 0,
        charityDone: Boolean(checks.charityDone),
        selfEvaluation: Boolean(checks.selfEvaluation),
        note: typeof data.note === 'string' ? data.note : '',
        updatedAt: new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/dailyLogs`);
  }

  try {
    const plansQ = query(
      collection(db, 'users', uid, 'monthlyPlans'),
      where('ownerId', '==', uid),
      limit(60)
    );
    const plansSnap = await getDocs(plansQ);
    plansSnap.forEach((d) => {
      const data = d.data();
      const monthKey = typeof data.monthKey === 'string' ? data.monthKey : d.id;
      plans[monthKey] = {
        ...createEmptyMonthlyPlan(monthKey),
        monthKey,
        themeTitle: typeof data.themeTitle === 'string' ? data.themeTitle : '',
        quranGoalNote:
          typeof data.quranGoalNote === 'string' ? data.quranGoalNote : '',
        hadithGoalNote:
          typeof data.hadithGoalNote === 'string' ? data.hadithGoalNote : '',
        bookToRead: typeof data.bookToRead === 'string' ? data.bookToRead : '',
        specialFastingDays: Array.isArray(data.specialFastingDays)
          ? data.specialFastingDays
          : [],
        milestones: Array.isArray(data.milestones) ? data.milestones : [],
        reflectionNote:
          typeof data.reflectionNote === 'string' ? data.reflectionNote : '',
        goalOverrides: data.goalOverrides || {},
        activeDayGoals: data.activeDayGoals || {},
      };
      if (typeof data.iyanatDate === 'string' && data.iyanatDate.trim()) {
        iyanatDates[monthKey] = data.iyanatDate;
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/monthlyPlans`);
  }

  try {
    const targetsQ = query(
      collection(db, 'users', uid, 'targets'),
      where('ownerId', '==', uid),
      limit(200)
    );
    const targetsSnap = await getDocs(targetsQ);
    targetsSnap.forEach((d) => {
      const data = d.data();
      peopleTargets.push({
        id: typeof data.id === 'string' ? data.id : d.id,
        name: typeof data.name === 'string' ? data.name : '',
        tag: typeof data.tag === 'string' ? data.tag.trim().slice(0, 60) : '',
        category:
          data.category === 'worker' || data.category === 'rukon'
            ? data.category
            : 'dawah',
        addedDate:
          typeof data.addedDate === 'string' && data.addedDate
            ? data.addedDate
            : null,
        contactDate:
          typeof data.contactDate === 'string' && data.contactDate
            ? data.contactDate
            : null,
        createdAt: new Date().toISOString(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/targets`);
  }

  const hasRemoteData =
    schema !== null ||
    Object.keys(logs).length > 0 ||
    Object.keys(plans).length > 0 ||
    peopleTargets.length > 0;

  return {
    hasRemoteData,
    schema,
    logs,
    plans,
    iyanatDates,
    peopleTargets,
  };
}

export async function syncProfileToFirestore(
  uid: string,
  profile: UserProfile
): Promise<void> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const payload = {
    displayName: String(profile.name || '').slice(0, 120),
    language: profile.language === 'en' ? 'en' : ('bn' as const),
    branch: String(profile.branch || '').slice(0, 120),
    thana: String(profile.thana || '').slice(0, 120),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(userRef, payload);
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'not-found') {
      try {
        await setDoc(userRef, {
          ownerId: uid,
          ...payload,
          createdAt: serverTimestamp(),
        });
        return;
      } catch (createErr) {
        handleFirestoreError(createErr, OperationType.CREATE, path);
      }
    }
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function syncSchemaToFirestore(
  uid: string,
  schema: TrackerSchema
): Promise<void> {
  const path = `users/${uid}/settings/tracker`;
  try {
    await setDoc(doc(db, 'users', uid, 'settings', 'tracker'), {
      ownerId: uid,
      schema: sanitizeForFirestore(schema),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncDailyLogToFirestore(
  uid: string,
  log: DailyLog
): Promise<void> {
  const dateKey = safeId(log.date);
  const path = `users/${uid}/dailyLogs/${dateKey}`;
  const values: Record<string, number> = {
    quranStudy: log.quranStudy || 0,
    quranMemorize: log.quranMemorize || 0,
    quranDars: log.quranDars || 0,
    hadithStudy: log.hadithStudy || 0,
    hadithMemorize: log.hadithMemorize || 0,
    tahajjudRakaat: log.tahajjudRakaat || 0,
    islamicBookPages: log.islamicBookPages || 0,
    masnunDua: log.masnunDua || 0,
    istighfarCount: log.istighfarCount || 0,
    dawahCount: log.dawahCount || 0,
    ...(log.values || {}),
  };
  const checks: Record<string, boolean> = {
    charityDone: Boolean(log.charityDone),
    selfEvaluation: Boolean(log.selfEvaluation),
    ...(log.customTasks || {}),
    ...(log.checks || {}),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'dailyLogs', dateKey), {
      ownerId: uid,
      date: log.date.slice(0, 10),
      prayers: sanitizeForFirestore(log.prayers),
      prayerDetails: sanitizeForFirestore(log.prayerDetails || {}),
      values: sanitizeForFirestore(values),
      checks: sanitizeForFirestore(checks),
      note: String(log.note || '').slice(0, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDailyLogFromFirestore(
  uid: string,
  dateStr: string
): Promise<void> {
  const dateKey = safeId(dateStr);
  const path = `users/${uid}/dailyLogs/${dateKey}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'dailyLogs', dateKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllDailyLogsFromFirestore(
  uid: string,
  dateKeys: string[]
): Promise<void> {
  if (dateKeys.length === 0) return;
  const path = `users/${uid}/dailyLogs`;
  try {
    const batch = writeBatch(db);
    dateKeys.slice(0, 400).forEach((d) => {
      batch.delete(doc(db, 'users', uid, 'dailyLogs', safeId(d)));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncMonthlyPlanToFirestore(
  uid: string,
  plan: MonthlyPlan,
  iyanatDate: string | null
): Promise<void> {
  const monthKey = safeId(plan.monthKey);
  const path = `users/${uid}/monthlyPlans/${monthKey}`;
  try {
    await setDoc(doc(db, 'users', uid, 'monthlyPlans', monthKey), {
      ownerId: uid,
      monthKey: plan.monthKey.slice(0, 7),
      themeTitle: String(plan.themeTitle || '').slice(0, 300),
      quranGoalNote: String(plan.quranGoalNote || '').slice(0, 500),
      hadithGoalNote: String(plan.hadithGoalNote || '').slice(0, 500),
      bookToRead: String(plan.bookToRead || '').slice(0, 300),
      specialFastingDays: (plan.specialFastingDays || []).slice(0, 10),
      milestones: sanitizeForFirestore((plan.milestones || []).slice(0, 30)),
      reflectionNote: String(plan.reflectionNote || '').slice(0, 1000),
      goalOverrides: sanitizeForFirestore(plan.goalOverrides || {}),
      activeDayGoals: sanitizeForFirestore(plan.activeDayGoals || {}),
      iyanatDate: String(iyanatDate || '').slice(0, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncTargetPersonToFirestore(
  uid: string,
  person: TargetPerson
): Promise<void> {
  const tid = safeId(person.id);
  const path = `users/${uid}/targets/${tid}`;
  try {
    await setDoc(doc(db, 'users', uid, 'targets', tid), {
      ownerId: uid,
      id: tid,
      name: String(person.name || '').slice(0, 120),
      tag: String(person.tag || '').trim().slice(0, 60),
      category: person.category || 'dawah',
      addedDate: String(person.addedDate || '').slice(0, 20),
      contactDate: String(person.contactDate || '').slice(0, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTargetPersonFromFirestore(
  uid: string,
  id: string
): Promise<void> {
  const tid = safeId(id);
  const path = `users/${uid}/targets/${tid}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'targets', tid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteUserWorkspaceFromFirestore(uid: string): Promise<void> {
  try {
    const subcollections = ['dailyLogs', 'monthlyPlans', 'targets'] as const;
    const batch = writeBatch(db);
    for (const sub of subcollections) {
      const q = query(
        collection(db, 'users', uid, sub),
        where('ownerId', '==', uid),
        limit(400)
      );
      const snap = await getDocs(q);
      snap.forEach((d) => batch.delete(d.ref));
    }
    batch.delete(doc(db, 'users', uid, 'settings', 'tracker'));
    batch.delete(doc(db, 'users', uid, 'private', 'info'));
    batch.delete(doc(db, 'users', uid));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}
