import { SANED_LAN_SERVER_KEY } from './apiConfig';

export interface SimpleStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const PREFIX = 'saned_static_web_v1_';

interface StoredDoctor {
  id: string;
  name: string;
  username: string;
  password?: string;
  visible: boolean;
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
}

const DEFAULT_DOCTORS: StoredDoctor[] = [
  {
    id: 'doc-admin',
    name: 'admin',
    username: 'admin',
    password: '',
    visible: true,
    isPrimary: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

const jsonResponse = (data: unknown, status = 200): Response =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const readJson = <T>(storage: SimpleStorage, key: string, fallback: T): T => {
  try {
    const raw = storage.getItem(`${PREFIX}${key}`);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

const writeJson = (storage: SimpleStorage, key: string, value: unknown): void => {
  try {
    storage.setItem(`${PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // Ignore quota errors in browser storage
  }
};

const sanitizeDoctor = (doc: StoredDoctor) => ({
  id: doc.id,
  name: doc.name,
  username: doc.username,
  visible: Boolean(doc.visible),
  hasPassword: Boolean(doc.password && doc.password.length > 0),
  isPrimary: Boolean(doc.isPrimary),
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

const parseBody = async (init?: RequestInit, input?: RequestInfo | URL): Promise<any> => {
  let raw: string | null = null;
  if (init && typeof init.body === 'string') {
    raw = init.body;
  } else if (typeof Request !== 'undefined' && input instanceof Request) {
    try {
      raw = await input.clone().text();
    } catch {
      raw = null;
    }
  }
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
};

const makeId = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const formatPatientRecord = (p: any) => ({
  ...p,
  id: String(p.id),
  is_recalled: p.is_recalled ? 1 : 0,
  walletBalance: p.walletBalance ?? p.wallet_balance ?? 0,
  medicalAlerts: Array.isArray(p.medicalAlerts) ? p.medicalAlerts : [],
  generalHealth: Array.isArray(p.generalHealth) ? p.generalHealth : [],
  toothStates: p.toothStates && typeof p.toothStates === 'object' ? p.toothStates : {},
  odfDossier: p.odfDossier,
  abandonedDates: Array.isArray(p.abandonedDates) ? p.abandonedDates : [],
  currentMedication: p.currentMedication ?? p.current_medication ?? '',
  information: p.information ?? '',
  address: p.address ?? '',
});

export function createStaticApiHandler(storage: SimpleStorage) {
  const ensureDoctors = (): StoredDoctor[] => {
    const existing = readJson<StoredDoctor[] | null>(storage, 'doctors', null);
    if (Array.isArray(existing) && existing.length > 0) return existing;
    writeJson(storage, 'doctors', DEFAULT_DOCTORS);
    return DEFAULT_DOCTORS;
  };

  return async (
    pathname: string,
    searchParams: URLSearchParams,
    method: string,
    body: any
  ): Promise<Response> => {
    const upperMethod = method.toUpperCase();

    // 1. Health, Trial & Network status
    if (pathname === '/api/trial/status') {
      return jsonResponse({
        isExpired: false,
        rawExpired: false,
        enforced: false,
        reason: 'active',
        daysRemaining: 365,
        totalTrialDays: 365,
      });
    }
    if (pathname === '/api/trial/extend') {
      return jsonResponse({ isExpired: false, enforced: false, reason: 'active', daysRemaining: 365 });
    }
    if (pathname === '/api/health') {
      return jsonResponse({ ok: true, status: 'ok', mode: 'static-web' });
    }
    if (pathname === '/api/local-ip') {
      const host = typeof window !== 'undefined' ? window.location.hostname || 'github.io' : 'github.io';
      return jsonResponse({ ip: host, port: 443 });
    }
    if (pathname === '/api/network/info') {
      const host = typeof window !== 'undefined' ? window.location.hostname || 'github.io' : 'github.io';
      const url = typeof window !== 'undefined' ? window.location.origin : 'https://github.io';
      return jsonResponse({
        success: true,
        ip: host,
        port: 443,
        url,
        activePeersCount: 1,
        peers: [],
        serverTime: new Date().toISOString(),
        pairingToken: '',
        status: 'active',
      });
    }
    if (pathname === '/api/check-internet') {
      return jsonResponse({ online: typeof navigator !== 'undefined' ? navigator.onLine : true });
    }
    if (pathname === '/api/storage-info') {
      return jsonResponse({ usedBytes: 0, totalBytes: 0, mode: 'browser' });
    }

    // 2. Doctors & Auth
    if (pathname === '/api/doctors/public' && upperMethod === 'GET') {
      const docs = ensureDoctors().filter((d) => d.visible !== false).map(sanitizeDoctor);
      return jsonResponse({ doctors: docs });
    }
    if (pathname === '/api/doctors/directory' && upperMethod === 'GET') {
      const docs = ensureDoctors().map((d) => ({
        id: d.id,
        name: d.name,
        visible: Boolean(d.visible),
        isPrimary: Boolean(d.isPrimary),
        createdAt: d.createdAt,
        updatedAt: d.updatedAt,
      }));
      return jsonResponse({ doctors: docs });
    }
    if (pathname === '/api/doctors/login' && upperMethod === 'POST') {
      const docs = ensureDoctors();
      const target = docs.find((d) => {
        if (body?.doctorId && String(d.id) === String(body.doctorId)) return true;
        const uname = String(body?.username || '').trim().toLowerCase();
        return uname && (d.username.toLowerCase() === uname || d.name.toLowerCase() === uname);
      });
      if (!target) {
        return jsonResponse({ error: 'Médecin introuvable.' }, 401);
      }
      if (target.password && target.password !== String(body?.password || '')) {
        return jsonResponse({ error: 'Mot de passe incorrect.' }, 401);
      }
      const token = `static-token-${target.id}`;
      writeJson(storage, 'session_doctor_id', target.id);
      return jsonResponse({ doctor: sanitizeDoctor(target), token });
    }
    if (pathname === '/api/doctors/session' && upperMethod === 'GET') {
      const docs = ensureDoctors();
      const sessionId = readJson<string | null>(storage, 'session_doctor_id', null);
      const doc = docs.find((d) => d.id === sessionId) || docs[0];
      return jsonResponse({ doctor: sanitizeDoctor(doc) });
    }
    if (pathname === '/api/doctors/logout' && upperMethod === 'POST') {
      storage.removeItem(`${PREFIX}session_doctor_id`);
      return jsonResponse({ success: true });
    }
    if (pathname === '/api/doctors' && upperMethod === 'GET') {
      const txs = readJson<any[]>(storage, 'treatments', []);
      const docs = ensureDoctors().map((d) => ({
        ...sanitizeDoctor(d),
        treatmentCount: txs.filter(
          (t) => String(t.doctorId || '') === d.id || String(t.doctor || '').toLowerCase() === d.name.toLowerCase()
        ).length,
      }));
      return jsonResponse({ doctors: docs });
    }
    if (pathname === '/api/doctors' && upperMethod === 'POST') {
      const docs = ensureDoctors();
      const now = new Date().toISOString();
      const name = String(body?.name || '').trim() || 'Médecin';
      const username =
        String(body?.username || '').trim() ||
        name
          .toLowerCase()
          .replace(/[^a-z0-9._-]+/g, '.')
          .replace(/^\.+|\.+$/g, '') ||
        'medecin';
      const created: StoredDoctor = {
        id: makeId('doc'),
        name,
        username,
        password: String(body?.password || ''),
        visible: body?.visible !== false,
        isPrimary: Boolean(body?.isPrimary),
        createdAt: now,
        updatedAt: now,
      };
      const next = [...docs, created];
      writeJson(storage, 'doctors', next);
      return jsonResponse({ doctor: sanitizeDoctor(created) }, 201);
    }
    const doctorIdMatch = pathname.match(/^\/api\/doctors\/([^/]+)$/);
    if (doctorIdMatch) {
      const docId = decodeURIComponent(doctorIdMatch[1]);
      const docs = ensureDoctors();
      if (upperMethod === 'PUT' || upperMethod === 'PATCH') {
        const now = new Date().toISOString();
        let updatedDoc: StoredDoctor | null = null;
        const next = docs.map((d) => {
          if (d.id !== docId) return d;
          updatedDoc = {
            ...d,
            ...(body?.name !== undefined ? { name: String(body.name).trim() } : {}),
            ...(body?.username !== undefined ? { username: String(body.username).trim() } : {}),
            ...(body?.password !== undefined && body.password !== '' ? { password: String(body.password) } : {}),
            ...(body?.clearPassword ? { password: '' } : {}),
            ...(body?.visible !== undefined ? { visible: Boolean(body.visible) } : {}),
            ...(body?.isPrimary !== undefined ? { isPrimary: Boolean(body.isPrimary) } : {}),
            updatedAt: now,
          };
          return updatedDoc;
        });
        writeJson(storage, 'doctors', next);
        return updatedDoc ? jsonResponse({ doctor: sanitizeDoctor(updatedDoc) }) : jsonResponse({ error: 'Not found' }, 404);
      }
      if (upperMethod === 'DELETE') {
        const next = docs.filter((d) => d.id !== docId);
        writeJson(storage, 'doctors', next.length > 0 ? next : DEFAULT_DOCTORS);
        return jsonResponse({ success: true });
      }
    }

    // 3. Settings
    if (pathname === '/api/settings') {
      const current = readJson<Record<string, any>>(storage, 'settings', {});
      if (upperMethod === 'GET') {
        return jsonResponse(current);
      }
      if (upperMethod === 'POST' || upperMethod === 'PUT' || upperMethod === 'PATCH') {
        const next = { ...current, ...(body || {}) };
        writeJson(storage, 'settings', next);
        return jsonResponse({ success: true, settings: next });
      }
    }
    if (pathname === '/api/settings/verify-system-pin') {
      const settings = readJson<Record<string, any>>(storage, 'settings', {});
      const storedPin = String(settings?.systemPin || '0000');
      const pin = String(body?.pin || '');
      return jsonResponse({ valid: !pin || pin === storedPin || pin === '0000' });
    }

    // 4. Patients
    if (pathname === '/api/patients/search' && upperMethod === 'GET') {
      const q = (searchParams.get('q') || '').trim().toLowerCase();
      const patients = readJson<any[]>(storage, 'patients', []).map(formatPatientRecord);
      if (!q) return jsonResponse([]);
      return jsonResponse(
        patients.filter(
          (p) =>
            String(p.full_name || '').toLowerCase().includes(q) ||
            String(p.phone || '').toLowerCase().includes(q)
        )
      );
    }

    if (pathname === '/api/patients' && upperMethod === 'GET') {
      const patients = readJson<any[]>(storage, 'patients', []).map(formatPatientRecord);
      return jsonResponse(patients);
    }

    if (pathname === '/api/patients' && upperMethod === 'POST') {
      const patients = readJson<any[]>(storage, 'patients', []);
      const now = new Date().toISOString();
      const created = formatPatientRecord({
        ...body,
        id: body?.id ? String(body.id) : String(Date.now()),
        created_at: body?.registration_date || body?.created_at || now,
        updated_at: now,
      });
      writeJson(storage, 'patients', [created, ...patients]);
      return jsonResponse(created, 201);
    }

    const patientSubMatch = pathname.match(/^\/api\/patients\/([^/]+)\/([^/]+)$/);
    if (patientSubMatch) {
      const patientId = decodeURIComponent(patientSubMatch[1]);
      const action = patientSubMatch[2];
      const patients = readJson<any[]>(storage, 'patients', []);

      if (action === 'appointments' && upperMethod === 'GET') {
        const appts = readJson<any[]>(storage, 'appointments', []);
        return jsonResponse(appts.filter((a) => String(a.patientId) === patientId));
      }

      if (action === 'prescriptions') {
        const allRx = readJson<any[]>(storage, 'prescriptions', []);
        if (upperMethod === 'GET') {
          return jsonResponse(allRx.filter((r) => String(r.patientId || r.patient_id) === patientId));
        }
        if (upperMethod === 'POST') {
          const rxId = body?.id ? String(body.id) : makeId('rx');
          const savedRx = {
            ...body,
            id: rxId,
            patient_id: patientId,
            patientId,
            created_at: body?.created_at || new Date().toISOString(),
          };
          const exists = allRx.some((r) => String(r.id) === rxId);
          const next = exists
            ? allRx.map((r) => (String(r.id) === rxId ? savedRx : r))
            : [savedRx, ...allRx];
          writeJson(storage, 'prescriptions', next);
          return jsonResponse(savedRx);
        }
      }

      let updatedPatient: any = null;
      const nextPatients = patients.map((p) => {
        if (String(p.id) !== patientId) return p;
        if (action === 'status') {
          updatedPatient = {
            ...p,
            status: body?.status ?? p.status,
            ...(body?.doctor !== undefined ? { doctor: body.doctor } : {}),
            ...(body?.reason !== undefined ? { reason: body.reason } : {}),
            ...(body?.is_anesthetized !== undefined ? { is_anesthetized: body.is_anesthetized } : {}),
            ...(body?.arrival_time !== undefined ? { arrival_time: body.arrival_time } : {}),
            ...(body?.check_in_time !== undefined ? { check_in_time: body.check_in_time } : {}),
          };
        } else if (action === 'reason') {
          updatedPatient = { ...p, reason: body?.reason ?? '' };
        } else if (action === 'phone') {
          updatedPatient = { ...p, phone: body?.phone ?? '' };
        } else if (action === 'note') {
          updatedPatient = { ...p, note: body?.note ?? '', notes: body?.note ?? p.notes };
        } else if (action === 'anesthesia') {
          updatedPatient = { ...p, is_anesthetized: Boolean(body?.is_anesthetized ?? body?.anesthetized) };
        } else if (action === 'call') {
          updatedPatient = { ...p, status: 'called', is_recalled: 1 };
        } else if (action === 'sent') {
          updatedPatient = { ...p, is_sent: true };
        } else if (action === 'appointment-status') {
          updatedPatient = { ...p, appointment_status: body?.appointment_status ?? body?.status };
        } else if (action === 'tooth-states') {
          updatedPatient = { ...p, toothStates: body?.toothStates ?? {} };
        } else if (action === 'odf-dossier') {
          updatedPatient = { ...p, odfDossier: body?.odfDossier ?? {} };
        } else {
          updatedPatient = { ...p, ...body };
        }
        return updatedPatient;
      });

      writeJson(storage, 'patients', nextPatients);
      if (action === 'tooth-states') {
        return jsonResponse({ success: true, toothStates: body?.toothStates ?? {} });
      }
      if (action === 'odf-dossier') {
        return jsonResponse({ success: true, odfDossier: body?.odfDossier ?? null });
      }
      return jsonResponse({
        success: true,
        patient: updatedPatient ? formatPatientRecord(updatedPatient) : null,
      });
    }

    const patientMatch = pathname.match(/^\/api\/patients\/([^/]+)$/);
    if (patientMatch) {
      const patientId = decodeURIComponent(patientMatch[1]);
      const patients = readJson<any[]>(storage, 'patients', []);
      if (upperMethod === 'GET') {
        const found = patients.find((p) => String(p.id) === patientId);
        return found ? jsonResponse(formatPatientRecord(found)) : jsonResponse({ error: 'Not found' }, 404);
      }
      if (upperMethod === 'PUT' || upperMethod === 'PATCH') {
        let updated: any = null;
        const next = patients.map((p) => {
          if (String(p.id) !== patientId) return p;
          updated = formatPatientRecord({ ...p, ...body, id: patientId, updated_at: new Date().toISOString() });
          return updated;
        });
        if (!updated) {
          updated = formatPatientRecord({ ...body, id: patientId, updated_at: new Date().toISOString() });
          next.unshift(updated);
        }
        writeJson(storage, 'patients', next);
        return jsonResponse(updated);
      }
      if (upperMethod === 'DELETE') {
        writeJson(
          storage,
          'patients',
          patients.filter((p) => String(p.id) !== patientId)
        );
        return jsonResponse({ success: true });
      }
    }

    const rxDeleteMatch = pathname.match(/^\/api\/prescriptions\/([^/]+)$/);
    if (rxDeleteMatch && upperMethod === 'DELETE') {
      const rxId = decodeURIComponent(rxDeleteMatch[1]);
      const allRx = readJson<any[]>(storage, 'prescriptions', []);
      writeJson(
        storage,
        'prescriptions',
        allRx.filter((r) => String(r.id) !== rxId)
      );
      return jsonResponse({ success: true });
    }

    // 5. Appointments
    if (pathname === '/api/appointments') {
      const appts = readJson<any[]>(storage, 'appointments', []);
      if (upperMethod === 'GET') return jsonResponse(appts);
      if (upperMethod === 'POST') {
        const nowIso = new Date().toISOString();
        const created = {
          ...body,
          id: body?.id ? String(body.id) : makeId('app'),
          created_at: body?.created_at || nowIso,
        };
        writeJson(storage, 'appointments', [...appts, created]);
        if (created.patientId && created.status !== 'cancelled') {
          const todayIso = nowIso.substring(0, 10);
          const apptDateNorm = typeof created.date === 'string' ? created.date.trim().substring(0, 10) : '';
          const pats = readJson<any[]>(storage, 'patients', []);
          let changed = false;
          const nextPats = pats.map((p) => {
            if (String(p.id) !== String(created.patientId)) return p;
            const rawDates = Array.isArray(p.abandonedDates)
              ? p.abandonedDates
              : Array.isArray(p.abandoned_dates)
              ? p.abandoned_dates
              : [];
            const hasAbToday =
              rawDates.some((d: string) => String(d).trim().substring(0, 10) === todayIso) ||
              (p.abandoned_at && String(p.abandoned_at).startsWith(todayIso));
            if (p.status !== 'abandoned' && !hasAbToday) return p;
            changed = true;
            const nextDates = rawDates.filter((d: string) => String(d).trim().substring(0, 10) !== todayIso);
            return {
              ...p,
              abandonedDates: nextDates,
              abandoned_dates: nextDates,
              abandoned_at: p.abandoned_at && String(p.abandoned_at).startsWith(todayIso) ? null : p.abandoned_at,
              ...(p.status === 'abandoned'
                ? {
                    status: apptDateNorm && apptDateNorm > todayIso ? 'appointment_future' : 'appointment_today',
                    appointment_date: apptDateNorm || p.appointment_date,
                    appointment_time: created.time || p.appointment_time,
                  }
                : {}),
            };
          });
          if (changed) writeJson(storage, 'patients', nextPats);
        }
        return jsonResponse(created, 201);
      }
    }
    const apptMatch = pathname.match(/^\/api\/appointments\/([^/]+)$/);
    if (apptMatch) {
      const appId = decodeURIComponent(apptMatch[1]);
      const appts = readJson<any[]>(storage, 'appointments', []);
      if (upperMethod === 'PUT' || upperMethod === 'PATCH') {
        const exists = appts.some((a) => String(a.id) === appId);
        const updated = { ...body, id: appId };
        const next = exists ? appts.map((a) => (String(a.id) === appId ? { ...a, ...updated } : a)) : [...appts, updated];
        writeJson(storage, 'appointments', next);
        return jsonResponse(updated);
      }
      if (upperMethod === 'DELETE') {
        writeJson(
          storage,
          'appointments',
          appts.filter((a) => String(a.id) !== appId)
        );
        return jsonResponse({ success: true });
      }
    }

    // 6. Treatments
    if (pathname === '/api/treatments/bulk-delete' && upperMethod === 'POST') {
      const ids = new Set(Array.isArray(body?.ids) ? body.ids.map(String) : []);
      const txs = readJson<any[]>(storage, 'treatments', []);
      writeJson(
        storage,
        'treatments',
        txs.filter((t) => !ids.has(String(t.id)))
      );
      return jsonResponse({ success: true });
    }
    if (pathname === '/api/treatments') {
      const txs = readJson<any[]>(storage, 'treatments', []);
      if (upperMethod === 'GET') return jsonResponse(txs);
      if (upperMethod === 'POST') {
        const txId = body?.id ? String(body.id) : makeId('tx');
        const saved = { ...body, id: txId };
        const exists = txs.some((t) => String(t.id) === txId);
        const next = exists ? txs.map((t) => (String(t.id) === txId ? { ...t, ...saved } : t)) : [...txs, saved];
        writeJson(storage, 'treatments', next);
        return jsonResponse(saved, 201);
      }
    }
    const txMatch = pathname.match(/^\/api\/treatments\/([^/]+)$/);
    if (txMatch) {
      const txId = decodeURIComponent(txMatch[1]);
      const txs = readJson<any[]>(storage, 'treatments', []);
      if (upperMethod === 'PUT' || upperMethod === 'PATCH') {
        const exists = txs.some((t) => String(t.id) === txId);
        const saved = { ...body, id: txId };
        const next = exists ? txs.map((t) => (String(t.id) === txId ? { ...t, ...saved } : t)) : [...txs, saved];
        writeJson(storage, 'treatments', next);
        return jsonResponse(saved);
      }
      if (upperMethod === 'DELETE') {
        writeJson(
          storage,
          'treatments',
          txs.filter((t) => String(t.id) !== txId)
        );
        return jsonResponse({ success: true });
      }
    }

    // 7. Laboratories
    if (pathname === '/api/laboratories') {
      const labs = readJson<any[]>(storage, 'laboratories', []);
      if (upperMethod === 'GET') return jsonResponse(labs);
      if (upperMethod === 'POST') {
        const id = body?.id ?? Date.now();
        const saved = { ...body, id };
        const exists = labs.some((l) => String(l.id) === String(id));
        const next = exists ? labs.map((l) => (String(l.id) === String(id) ? saved : l)) : [...labs, saved];
        writeJson(storage, 'laboratories', next);
        return jsonResponse(saved);
      }
    }
    const labMatch = pathname.match(/^\/api\/laboratories\/([^/]+)$/);
    if (labMatch && upperMethod === 'DELETE') {
      const labId = decodeURIComponent(labMatch[1]);
      const labs = readJson<any[]>(storage, 'laboratories', []);
      writeJson(
        storage,
        'laboratories',
        labs.filter((l) => String(l.id) !== labId)
      );
      return jsonResponse({ success: true });
    }

    // 8. Photos
    if (pathname === '/api/photos') {
      const photos = readJson<any[]>(storage, 'photos', []);
      if (upperMethod === 'GET') {
        const patientId = searchParams.get('patientId');
        return jsonResponse(
          patientId ? photos.filter((p) => String(p.patientId || p.patient_id) === String(patientId)) : photos
        );
      }
      if (upperMethod === 'POST') {
        const items = (Array.isArray(body) ? body : [body]).map((p: any) => ({
          ...p,
          id: p.id || makeId('photo'),
          patientId: String(p.patientId || p.patient_id || ''),
          patient_id: String(p.patientId || p.patient_id || ''),
          rotation: Number(p.rotation) || 0,
        }));
        const byId = new Map(photos.map((p) => [String(p.id), p]));
        for (const item of items) byId.set(String(item.id), item);
        writeJson(storage, 'photos', Array.from(byId.values()));
        return jsonResponse({ success: true, photos: items });
      }
    }
    const photoRotMatch = pathname.match(/^\/api\/photos\/([^/]+)\/rotation$/);
    if (photoRotMatch) {
      const photoId = decodeURIComponent(photoRotMatch[1]);
      const photos = readJson<any[]>(storage, 'photos', []);
      const next = photos.map((p) => (String(p.id) === photoId ? { ...p, rotation: body?.rotation ?? 0 } : p));
      writeJson(storage, 'photos', next);
      return jsonResponse({ success: true });
    }
    const photoMatch = pathname.match(/^\/api\/photos\/([^/]+)$/);
    if (photoMatch && upperMethod === 'DELETE') {
      const photoId = decodeURIComponent(photoMatch[1]);
      const photos = readJson<any[]>(storage, 'photos', []);
      writeJson(
        storage,
        'photos',
        photos.filter((p) => String(p.id) !== photoId)
      );
      return jsonResponse({ success: true });
    }

    // 9. Stats, Daily Log, Intercom, Nurse Tasks & Misc
    if (pathname === '/api/stats') {
      const patients = readJson<any[]>(storage, 'patients', []);
      const appts = readJson<any[]>(storage, 'appointments', []);
      const today = new Date().toISOString().slice(0, 10);
      return jsonResponse({
        totalPatients: patients.length,
        todayAppointments: appts.filter((a) => a.date === today).length,
        waitingCount: patients.filter((p) => p.status === 'waiting' || p.status === 'called').length,
      });
    }
    if (pathname === '/api/daily-log') {
      const logs = readJson<any[]>(storage, 'daily_log', []);
      if (upperMethod === 'GET') return jsonResponse(logs);
      if (upperMethod === 'POST') {
        const entry = { ...body, id: makeId('log'), created_at: new Date().toISOString() };
        writeJson(storage, 'daily_log', [entry, ...logs].slice(0, 200));
        return jsonResponse({ success: true, entry });
      }
    }
    if (pathname === '/api/intercom/messages') {
      const msgs = readJson<any[]>(storage, 'intercom', []);
      if (upperMethod === 'GET') return jsonResponse(msgs);
      if (upperMethod === 'POST') {
        const msg = { ...body, id: makeId('msg'), created_at: new Date().toISOString(), read: false };
        writeJson(storage, 'intercom', [...msgs, msg].slice(-100));
        return jsonResponse(msg);
      }
    }
    if (pathname === '/api/intercom/messages/read') {
      const msgs = readJson<any[]>(storage, 'intercom', []).map((m) => ({ ...m, read: true }));
      writeJson(storage, 'intercom', msgs);
      return jsonResponse({ success: true });
    }
    if (pathname === '/api/nurse-tasks') {
      const tasks = readJson<any[]>(storage, 'nurse_tasks', []);
      if (upperMethod === 'GET') return jsonResponse(tasks);
      if (upperMethod === 'POST') {
        const task = { ...body, id: body?.id ?? Date.now(), status: body?.status || 'pending', created_at: new Date().toISOString() };
        writeJson(storage, 'nurse_tasks', [task, ...tasks]);
        return jsonResponse(task);
      }
    }
    if (pathname.startsWith('/api/nurse-tasks/')) {
      return jsonResponse({ success: true });
    }
    if (pathname === '/api/calls' || pathname === '/api/system-logs') {
      return jsonResponse([]);
    }
    if (pathname.startsWith('/api/')) {
      return jsonResponse({ success: true });
    }

    return jsonResponse({ error: 'Not found' }, 404);
  };
}

let staticFallbackInstalled = false;

export function isStaticWebWithoutServer(): boolean {
  return (
    import.meta.env.VITE_STATIC_PAGES_MODE === 'true' &&
    typeof window !== 'undefined' &&
    !window.localStorage.getItem(SANED_LAN_SERVER_KEY)
  );
}

export function installStaticWebFallback(): void {
  if (typeof window === 'undefined' || staticFallbackInstalled) return;
  const originalFetch = window.fetch.bind(window);
  const handler = createStaticApiHandler(window.localStorage);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    try {
      const customServer = window.localStorage.getItem(SANED_LAN_SERVER_KEY);
      const rawUrl =
        typeof input === 'string'
          ? input
          : input instanceof URL
          ? input.toString()
          : input.url;

      const parsedUrl = new URL(rawUrl, window.location.origin);
      const isSameOriginApi =
        parsedUrl.origin === window.location.origin && parsedUrl.pathname.startsWith('/api/');
      const isRelativeApi = typeof input === 'string' && input.startsWith('/api/');

      if (!customServer && (isRelativeApi || isSameOriginApi)) {
        const method =
          init?.method ||
          (typeof Request !== 'undefined' && input instanceof Request ? input.method : 'GET');
        const body = await parseBody(init, input);
        return await handler(parsedUrl.pathname, parsedUrl.searchParams, method, body);
      }
    } catch {
      // Fall back to native fetch if URL parsing fails
    }

    return originalFetch(input, init);
  };

  staticFallbackInstalled = true;
}
