import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Cloud, Check, Loader2, HelpCircle, RefreshCw, LogIn, LogOut, Eye, EyeOff, Shield, Phone, Smartphone, Copy, Bluetooth, Save, Database, FolderOpen, HardDrive, Calendar } from 'lucide-react';
import { Patient } from '../types';

interface GoogleSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  patients: Patient[];
  onShowToast: (toast: { show: boolean; message: string; type?: 'success' | 'error' | 'warning' }) => void;
  isInline?: boolean;
}

interface SyncSettings {
  clientId: string;
  apiKey: string;
  syncEnabled: boolean;
  autoSync: boolean;
  accessToken: string | null;
  tokenExpiry: number | null;
}

const GoogleSettingsModal: React.FC<GoogleSettingsModalProps> = ({
  isOpen,
  onClose,
  patients,
  onShowToast,
  isInline
}) => {
  const [localConfig, setLocalConfig] = useState<SyncSettings>({
    clientId: '',
    apiKey: '',
    syncEnabled: false,
    autoSync: true,
    accessToken: null,
    tokenExpiry: null
  });

  const [showApiKey, setShowApiKey] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [manualToken, setManualToken] = useState('');
  const [_isCopied, _setIsCopied] = useState(false);
  const [activeTab, setActiveTab ] = useState<'contacts' | 'calendar' | 'click_to_call' | 'google_login'>('contacts');
  const [isCodeCopied, setIsCodeCopied] = useState(false);
  const [_isCallCodeCopied, setIsCallCodeCopied] = useState(false);
  const [isDaemonCodeCopied, setIsDaemonCodeCopied] = useState(false);
  const [doctorSession, setDoctorSession] = useState<{ name: string; email: string; picture: string; accessToken: string; expiry: number } | null>(null);

  const [localCallConfig, setLocalCallConfig] = useState({
    connectionMethod: 'adb', // 'adb' | 'serial'
    localPort: '5000',
    sqlitePath: 'C:\\SanedDZ\\patients.db',
    adbPath: 'C:\\platform-tools\\adb.exe',
    deviceId: 'auto',
    comPort: 'COM3',
    isActive: false,
    smsTime: '20:00',
    smsTemplate: 'مرحباً {patient_name}، نذكرك بموعدك غداً في عيادة الأسنان على الساعة {appointment_time}.',
    smsEnabled: false,
  });
  
  // Progress states for bulk synchronization
  const [isBulkSyncing, setIsBulkSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState({ current: 0, total: 0, success: 0, error: 0 });



  // Google Contacts Silent Background/Offline Sync States
  const [offlineContactsConfig, setOfflineContactsConfig] = useState({
    client_id: '',
    client_secret: '',
    refresh_token: '',
    enabled: false
  });
  const [isSavingContactsConfig, setIsSavingContactsConfig] = useState(false);
  const [showContactsSecret, setShowContactsSecret] = useState(false);
  const [showContactsRefreshToken, setShowContactsRefreshToken] = useState(false);
  const [showContactsGuide, setShowContactsGuide] = useState(true);

  const fetchOfflineContactsConfig = async () => {
    try {
      const res = await fetch('/api/contacts/config');
      if (res.ok) {
        const data = await res.json();
        setOfflineContactsConfig({
          client_id: data.client_id || '',
          client_secret: data.client_secret ? '••••••••••••••••' : '',
          refresh_token: data.refresh_token ? '••••••••••••••••' : '',
          enabled: !!data.enabled
        });
      }
    } catch (err) {
      console.error('Failed to fetch offline contacts configuration:', err);
    }
  };

  const handleSaveOfflineContactsConfig = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSavingContactsConfig(true);
    try {
      const cleanSecret = offlineContactsConfig.client_secret === '••••••••••••••••' ? undefined : offlineContactsConfig.client_secret;
      const cleanRefresh = offlineContactsConfig.refresh_token === '••••••••••••••••' ? undefined : offlineContactsConfig.refresh_token;

      const res = await fetch('/api/contacts/save-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: offlineContactsConfig.client_id,
          client_secret: cleanSecret,
          refresh_token: cleanRefresh,
          enabled: offlineContactsConfig.enabled
        })
      });
      if (res.ok) {
        onShowToast({
          show: true,
          message: "تم حفظ إعدادات مزامنة جهات اتصال قوقل بنجاح !",
          type: 'success'
        });
        await fetchOfflineContactsConfig();
        return true;
      } else {
        const errData = await res.json();
        throw new Error(errData.error || "خطأ أثناء حفظ التحديثات.");
      }
    } catch (err: any) {
      onShowToast({
        show: true,
        message: err.message || "خطأ أثناء حفظ التحديثات",
        type: 'error'
      });
      return false;
    } finally {
      setIsSavingContactsConfig(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchOfflineContactsConfig();
    }
  }, [isOpen]);

  // Load configuration from localStorage
  useEffect(() => {
    if (isOpen) {
      const savedDocSession = localStorage.getItem('google_auth_doctor_session');
      if (savedDocSession) {
        try {
          const parsed = JSON.parse(savedDocSession);
          if (parsed && parsed.expiry > Date.now()) {
            setDoctorSession(parsed);
          } else {
            localStorage.removeItem('google_auth_doctor_session');
          }
        } catch (e) {
          console.error('Failed to parse doctor session', e);
        }
      }

      const saved = localStorage.getItem('google_sync_settings');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setLocalConfig({
            clientId: parsed.clientId || '',
            apiKey: parsed.apiKey || '',
            syncEnabled: !!parsed.syncEnabled,
            autoSync: parsed.autoSync !== false,
            accessToken: parsed.accessToken || null,
            tokenExpiry: parsed.tokenExpiry || null
          });
        } catch (e) {
          console.error('Failed to parse google_sync_settings', e);
        }
      }

      const savedCallConfig = localStorage.getItem('local_call_listener_settings');
      if (savedCallConfig) {
        try {
          const parsed = JSON.parse(savedCallConfig);
          setLocalCallConfig({
            connectionMethod: parsed.connectionMethod || 'adb',
            localPort: parsed.localPort || '5000',
            sqlitePath: parsed.sqlitePath || 'C:\\SanedDZ\\patients.db',
            adbPath: parsed.adbPath || 'C:\\platform-tools\\adb.exe',
            deviceId: parsed.deviceId || 'auto',
            comPort: parsed.comPort || 'COM3',
            isActive: !!parsed.isActive,
            smsTime: parsed.smsTime || '20:00',
            smsTemplate: parsed.smsTemplate || 'مرحباً {patient_name}، نذكرك بموعدك غداً في عيادة الأسنان على الساعة {appointment_time}.',
            smsEnabled: !!parsed.smsEnabled,
          });
        } catch (e) {
          console.error('Failed to parse local_call_listener_settings', e);
        }
      }
    }
  }, [isOpen]);

  // Saves config to local storage
  const saveConfig = (newConfig: SyncSettings) => {
    setLocalConfig(newConfig);
    localStorage.setItem('google_sync_settings', JSON.stringify(newConfig));
  };

  const saveLocalCallConfig = (newConfig: typeof localCallConfig) => {
    setLocalCallConfig(newConfig);
    localStorage.setItem('local_call_listener_settings', JSON.stringify(newConfig));
  };

  const handleToggleSync = () => {
    const updated = { ...localConfig, syncEnabled: !localConfig.syncEnabled };
    saveConfig(updated);
    onShowToast({
      show: true,
      message: updated.syncEnabled 
        ? "Synchronisation des contacts activée" 
        : "Synchronisation des contacts désactivée",
      type: 'success'
    });
  };

  const handleToggleAutoSync = () => {
    const updated = { ...localConfig, autoSync: !localConfig.autoSync };
    saveConfig(updated);
  };

  // Google OAuth2 Token Flow
  const handleConnectGoogle = () => {
    if (!localConfig.clientId) {
      onShowToast({
        show: true,
        message: "Veuillez d'abord saisir un Client ID Google",
        type: 'warning'
      });
      return;
    }

    const gWin = window as any;
    if (!gWin.google || !gWin.google.accounts || !gWin.google.accounts.oauth2) {
      onShowToast({
        show: true,
        message: "SDK Google non chargé. Vérifiez votre connexion Internet.",
        type: 'error'
      });
      return;
    }

    try {
      const client = gWin.google.accounts.oauth2.initTokenClient({
        client_id: localConfig.clientId.trim(),
        scope: 'https://www.googleapis.com/auth/contacts',
        callback: (response: any) => {
          if (response && response.access_token) {
            const expiry = Date.now() + (response.expires_in * 1000);
            const updated = {
              ...localConfig,
              accessToken: response.access_token,
              tokenExpiry: expiry
            };
            saveConfig(updated);
            onShowToast({
              show: true,
              message: "Connexion Google réussie avec succès !",
              type: 'success'
            });
          } else {
            onShowToast({
              show: true,
              message: "Échec de l'obtention du jeton d'accès Google.",
              type: 'error'
            });
          }
        },
        error_callback: (err: any) => {
          console.error("GIS Error:", err);
          onShowToast({
            show: true,
            message: "Erreur lors de la connexion Google.",
            type: 'error'
          });
        }
      });

      client.requestAccessToken({ prompt: 'consent' });
    } catch (error: any) {
      console.error("OAuth init error:", error);
      onShowToast({
        show: true,
        message: error.message || "Erreur lors du lancement de la connexion Google.",
        type: 'error'
      });
    }
  };

  const handleDisconnectGoogle = () => {
    const updated = {
      ...localConfig,
      accessToken: null,
      tokenExpiry: null
    };
    saveConfig(updated);
    onShowToast({
      show: true,
      message: "Déconnecté du compte Google",
      type: 'success'
    });
  };

  const handleConnectGoogleDoctor = () => {
    if (!localConfig.clientId) {
      onShowToast({
        show: true,
        message: "Veuillez d'abord saisir un Client ID Google",
        type: 'warning'
      });
      return;
    }

    const gWin = window as any;
    if (!gWin.google || !gWin.google.accounts || !gWin.google.accounts.oauth2) {
      onShowToast({
        show: true,
        message: "SDK Google non chargé. Vérifiez votre connexion Internet.",
        type: 'error'
      });
      return;
    }

    try {
      const client = gWin.google.accounts.oauth2.initTokenClient({
        client_id: localConfig.clientId.trim(),
        scope: 'openid email profile https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email',
        callback: async (response: any) => {
          if (response && response.access_token) {
            try {
              const uRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: `Bearer ${response.access_token}` }
              });
              if (uRes.ok) {
                const userData = await uRes.json();
                const sessionData = {
                  accessToken: response.access_token,
                  name: userData.name || userData.email,
                  email: userData.email,
                  picture: userData.picture || '',
                  expiry: Date.now() + (response.expires_in * 1000)
                };
                localStorage.setItem('google_auth_doctor_session', JSON.stringify(sessionData));
                setDoctorSession(sessionData);
                onShowToast({
                  show: true,
                  message: `Connexion réussie ! Bienvenue ${userData.name}`,
                  type: 'success'
                });
              } else {
                onShowToast({
                  show: true,
                  message: "Erreur lors de la récupération du profil utilisateur.",
                  type: 'error'
                });
              }
            } catch (err) {
              console.error(err);
              onShowToast({
                show: true,
                message: "Erreur réseau lors de la récupération du profil Google.",
                type: 'error'
              });
            }
          } else {
            onShowToast({
              show: true,
              message: "Échec de l'obtention du jeton d'accès Google.",
              type: 'error'
            });
          }
        },
        error_callback: (err: any) => {
          console.error("GIS Error:", err);
          onShowToast({
            show: true,
            message: "Erreur lors de l'authentification Google.",
            type: 'error'
          });
        }
      });

      client.requestAccessToken({ prompt: 'consent' });
    } catch (error: any) {
      console.error("OAuth init error:", error);
      onShowToast({
        show: true,
        message: error.message || "Erreur lors du lancement de la connexion Google.",
        type: 'error'
      });
    }
  };

  const handleDisconnectGoogleDoctor = () => {
    localStorage.removeItem('google_auth_doctor_session');
    setDoctorSession(null);
    onShowToast({
      show: true,
      message: "Déconnecté du compte Google",
      type: 'success'
    });
  };

  const isTokenValid = localConfig.accessToken && localConfig.tokenExpiry && (Date.now() < localConfig.tokenExpiry);

  // Bulk synchronizer logic
  const handleBulkSync = async () => {
    if (!isTokenValid) {
      onShowToast({
        show: true,
        message: "Veuillez connecter votre compte Google d'abord",
        type: 'warning'
      });
      return;
    }

    const patientsWithPhones = patients.filter(p => p.phone && p.phone.trim().length > 0);
    if (patientsWithPhones.length === 0) {
      onShowToast({
        show: true,
        message: "Aucun patient avec un numéro de téléphone valide à synchroniser.",
        type: 'warning'
      });
      return;
    }

    setIsBulkSyncing(true);
    setSyncProgress({ current: 0, total: patientsWithPhones.length, success: 0, error: 0 });

    const mappingsStr = localStorage.getItem('google_contact_mappings') || '{}';
    const mappings = JSON.parse(mappingsStr);

    const headers = {
      'Authorization': `Bearer ${localConfig.accessToken}`,
      'Content-Type': 'application/json'
    };

    const apiKeySuffix = localConfig.apiKey ? `&key=${localConfig.apiKey}` : '';

    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < patientsWithPhones.length; i++) {
      const patient = patientsWithPhones[i];
      setSyncProgress(prev => ({ ...prev, current: i + 1 }));

      const resourceName = mappings[patient.id];
      let done = false;

      // Try update if resource Name already exists
      if (resourceName) {
        try {
          const getRes = await fetch(
            `https://people.googleapis.com/v1/${resourceName}?personFields=names,phoneNumbers,metadata${apiKeySuffix}`,
            { headers }
          );
          if (getRes.ok) {
            const currentContact = await getRes.json();
            const etag = currentContact.etag;

            const updateRes = await fetch(
              `https://people.googleapis.com/v1/${resourceName}:updateContact?updatePersonFields=names,phoneNumbers${apiKeySuffix}`,
              {
                method: 'PATCH',
                headers,
                body: JSON.stringify({
                  etag,
                  names: [{ givenName: patient.full_name }],
                  phoneNumbers: [{ value: patient.phone, type: 'mobile' }]
                })
              }
            );
            if (updateRes.ok) {
              successCount++;
              done = true;
            }
          }
        } catch (e) {
          console.error(`Error updating contact for patient ${patient.full_name}`, e);
        }
      }

      // Create new contact if not updated
      if (!done) {
        try {
          const createRes = await fetch(
            `https://people.googleapis.com/v1/people:createContact?key=${localConfig.apiKey || ''}`,
            {
              method: 'POST',
              headers,
              body: JSON.stringify({
                names: [{ givenName: patient.full_name }],
                phoneNumbers: [{ value: patient.phone, type: 'mobile' }]
              })
            }
          );
          if (createRes.ok) {
            const createdContact = await createRes.json();
            const newResName = createdContact.resourceName;
            if (newResName) {
              mappings[patient.id] = newResName;
              successCount++;
              done = true;
            } else {
              errorCount++;
            }
          } else {
            errorCount++;
          }
        } catch (err) {
          console.error(`Error creating contact for patient ${patient.full_name}`, err);
          errorCount++;
        }
      }

      setSyncProgress(prev => ({
        ...prev,
        success: successCount,
        error: errorCount
      }));

      // Small delay to prevent rate limit issues
      await new Promise(r => setTimeout(r, 200));
    }

    // Save mapping to localStorage
    localStorage.setItem('google_contact_mappings', JSON.stringify(mappings));
    setIsBulkSyncing(false);
    onShowToast({
      show: true,
      message: `Synchronisation terminée ! Rapprochement réussi : ${successCount}, Échecs : ${errorCount}`,
      type: 'success'
    });
  };

  const pythonCode = `import pandas as pd
import streamlit as st
from datetime import datetime, timedelta
from google.oauth2 import service_account
from googleapiclient.discovery import build

# ==========================================
# 1. إعداد الـ Credentials والاتصال بـ Google Calendar API
# ==========================================
SCOPES = ['https://www.googleapis.com/auth/calendar']
# 💡 تأكد دائمًا من تسمية الملف credentials.json وضعه في المجلد الرئيسي لتطبيقك
SERVICE_ACCOUNT_FILE = 'credentials.json'

def get_calendar_service():
    """تهيئة والاتصال بخدمة تقويم قوقل باستخدام حساب الخدمة."""
    creds = service_account.Credentials.from_service_account_file(
        SERVICE_ACCOUNT_FILE, scopes=SCOPES
    )
    return build('calendar', 'v3', credentials=creds)

# ==========================================
# 2. جدول الـ Emojis المقترحة لسهيل القراءة وتصنيف المواعيد
# ==========================================
VISIT_EMOJIS = {
    "فحص / استشارة": "🦷",      # فحص روتيني وعام
    "علاج عصب / حشو": "📥",     # de soins
    "تبييض / تجميل": "✨",     # تبييض وتجميل الأسنان
    "تقويم الأسنان ODF": "💎",  # Orthodontie
    "جراحة / زراعة": "🩺",     # Implantologie & chirurgie
    "حالة طارئة": "⚠️",         # Urgences
    "أخرى": "📅"               # نوع موعد آخر
}

# ==========================================
# 3. دالة إضافة موعد جديد (Add Appointment)
# ==========================================
def add_appointment(calendar_id, patient_name, visit_type, phone, reason, start_time_str, notes=""):
    """
    إضافة موعد جديد إلى تدوينة التقويم ويقوم بحساب تاريخ ووقت النهاية تلقائياً (+30 دقيقة).
    
    المعاملات:
    - start_time_str: تاريخ الموعد بصيغة ISO (مثال: '2026-05-31T15:30:00')
    """
    try:
        service = get_calendar_service()
        
        # تحويل وقت البداية إلى كائن datetime وحساب وقت النهاية بإضافة 30 دقيقة
        start_dt = datetime.fromisoformat(start_time_str)
        end_dt = start_dt + timedelta(minutes=30)
        
        # اختيار الـ Emoji المقترح بناءً على نوع الزيارة لسهولة تمييز الموعد من الهاتف
        emoji = VISIT_EMOJIS.get(visit_type, "📅")
        summary = f"{emoji} {patient_name}"
        
        # صياغة الوصف التفصيلي للموعد بصيغة احترافية
        description = (
            f"📞 رقم الهاتف: {phone}\\n"
            f"📌 سبب الزيارة: {reason}\\n"
            f"🦷 تصنيف العلاج: {visit_type}\\n"
            f"📝 ملاحظات إضافية:\\n{notes}"
        )
        
        event = {
            'summary': summary,
            'description': description,
            'start': {
                'dateTime': start_dt.isoformat(),
                'timeZone': 'Africa/Algiers',  # المنطقة الزمنية الافتراضية للجزائر
            },
            'end': {
                'dateTime': end_dt.isoformat(),
                'timeZone': 'Africa/Algiers',
            },
        }
        
        # إرسال الموعد وإدراجه في تقويم قوقل
        created_event = service.events().insert(calendarId=calendar_id, body=event).execute()
        return created_event.get('htmlLink')
    except Exception as e:
        st.error(f"❌ حدث خطأ أثناء إضافة الموعد: {e}")
        return None

# ==========================================
# 4. دالة جلب المواعيد (Fetch Appointments)
# ==========================================
def fetch_appointments(calendar_id, max_results=50):
    """
    جلب كافة المواعيد القادمة في التقويم وتحويلها إلى جدول Pandas DataFrame لعرضها المباشر في Streamlit.
    """
    try:
        service = get_calendar_service()
        now = datetime.utcnow().isoformat() + 'Z'  # الحصول على توقيت غرينتش UTC
        
        events_result = service.events().list(
            calendarId=calendar_id,
            timeMin=now,
            maxResults=max_results,
            singleEvents=True,
            orderBy='startTime'
        ).execute()
        
        events = events_result.get('items', [])
        
        if not events:
            return pd.DataFrame()
            
        appointments_list = []
        for event in events:
            start = event['start'].get('dateTime', event['start'].get('date'))
            end = event['end'].get('dateTime', event['end'].get('date'))
            
            appointments_list.append({
                "المريض (الموعد)": event.get('summary', 'بدون تدوينة رئيسية'),
                "بداية التوقيت": start,
                "نهاية التوقيت": end,
                "التفاصيل والإشارة": event.get('description', 'لا يوجد وصف'),
                "رابط التقويم المباشر": event.get('htmlLink')
            })
            
        return pd.DataFrame(appointments_list)
    except Exception as e:
        st.error(f"❌ حدث خطأ أثناء جلب المواعيد: {e}")
        return pd.DataFrame()

# ==========================================
# 5. عرض واجهة الاستخدام في تطبيق Streamlit
# ==========================================
st.title("🦷 نظام إدارة عيادة Saned DZ - تقويم قوقل")

# إدخال معرف التقويم والبيانات
cal_id = st.text_input("أدخل معرف التقويم (Calendar ID)", "your_calendar_id@group.calendar.google.com")

st.subheader("➕ إضافة موعد جديد للمريض")
with st.form("new_appointment_form"):
    pat_name = st.text_input("اسم المريض بالكامل")
    phone_number = st.text_input("رقم هاتف المريض")
    v_type = st.selectbox("نوع الزيارة / الفحص", list(VISIT_EMOJIS.keys()))
    visit_reason = st.text_input("سبب الزيارة التفصيلي")
    app_date = st.date_input("تاريخ الموعد")
    app_time = st.time_input("ساعة الموعد")
    extra_comments = st.text_area("ملاحظات أخرى")
    
    submit_btn = st.form_submit_button("إضافة الموعد وحفظه سحابياً")
    
    if submit_btn:
        if pat_name and phone_number:
            # صياغة التاريخ والوقت بصيغة ISO
            combined_datetime = datetime.combine(app_date, app_time).isoformat()
            
            with st.spinner("جاري حفظ الموعد في تدوينات التقويم بقوقل..."):
                link = add_appointment(
                    calendar_id=cal_id,
                    patient_name=pat_name,
                    visit_type=v_type,
                    phone=phone_number,
                    reason=visit_reason,
                    start_time_str=combined_datetime,
                    notes=extra_comments
                )
                if link:
                    st.success("🎉 تم حجز الموعد بنجاح ومزامنته مع الهاتف!")
                    st.markdown(f"[🔗 انقر هنا لفتح الموعد في تقويم قوقل]({link})")
        else:
            st.warning("⚠️ يرجى إدخال اسم المريض ورقم الهاتف أولاً.")

st.write("---")

st.subheader("📅 المواعيد القادمة في العيادة")
if st.button("تحديث وجلب المواعيد القادمة"):
    with st.spinner("جاري جلب المواعيد من مساحة قوقل..."):
        df = fetch_appointments(cal_id)
        if not df.empty:
            st.dataframe(df, use_container_width=True)
        else:
            st.info("لا توجد مواعيد قادمة مبرمجة أو لم يتم العثور على أي معلومات.")`;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(pythonCode);
    setIsCodeCopied(true);
    setTimeout(() => setIsCodeCopied(false), 2000);
  };

  const clickToCallPythonCode = `import streamlit as st

# ==========================================
# 1. دالة لتوليد رابط الاتصال بلمسة زر ذكية (Click-to-Call) في Streamlit
# ==========================================
def click_to_call_button(phone_number: str, patient_name: str):
    """
    توليد زر HTML أنيق يدعم بروتوكول tel: لإرسال الرقم مباشرة
    إلى الهاتف المرتبط أو تطبيق Phone Link على ويندوز.
    """
    # تنظيف رقم الهاتف من الفراغات والرموز الزائدة
    clean_phone = phone_number.strip().replace(" ", "").replace("-", "")
    
    # تنسيق تصميم الزر بلغة CSS متناسقة مع متطلبات العيادة الاحترافية
    html_code = f'''
    <a href="tel:{clean_phone}" target="_blank" style="
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        background-color: #2563eb;
        color: white;
        font-weight: bold;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 14px;
        padding: 10px 20px;
        border-radius: 12px;
        box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2);
        transition: all 0.2s ease-in-out;
        border: none;
        cursor: pointer;
    " onmouseover="this.style.backgroundColor='#1d4ed8'" onmouseout="this.style.backgroundColor='#2563eb'">
        📞 اتصل بالمريض: {patient_name}
    </a>
    '''
    # عرض الرابط داخل Streamlit كـ HTML حقيقي
    st.markdown(html_code, unsafe_allow_html=True)

# ==========================================
# 2. مثال حي لطريقة عرض المريض مع زر الاتصال التلقائي
# ==========================================
st.title("عيادة Saned DZ - كاشف ومجري المكالمات الرقمي 🩺")

# بيانات تجريبية لمحاكاة استخراج معلومات المرضى من قاعدة البيانات
patient_data = {
    "name": "كمال بن شرقي",
    "phone": "+213555123456",
    "status": "مؤكد",
    "next_visit": "فحص تقويم الأسنان ODF"
}

st.subheader("📋 تفاصيل المريض الحالي")
col1, col2 = st.columns(2)

with col1:
    st.write(f"👤 **المريض:** {patient_data['name']}")
    st.write(f"🩹 **حالة البحث:** {patient_data['next_visit']}")

with col2:
    st.write(f"📱 **رقم الهاتف:** \`{patient_data['phone']}\`")
    # توليد زر الاتصال الذكي من المتصفح مباشرة
    click_to_call_button(patient_data['phone'], patient_data['name'])
`;

  const localCallDaemonPythonCode = `import sys
import os
import re
import time
import sqlite3
import subprocess
import requests
import threading
from datetime import datetime, timedelta

# =====================================================================
# الإعدادات والمتغيرات الممررة من واجهة المستخدم (تحديث تلقائي)
# =====================================================================
CONNECTION_METHOD = "${localCallConfig.connectionMethod}"       # الخيار المحدد: adb أو serial
ADB_EXECUTABLE = r"${localCallConfig.adbPath}"   # مسار ملف ADB المكتوب بالإعدادات
DEVICE_ID = "${localCallConfig.deviceId}"                # جهاز الأندرويد المستهدف
COM_PORT = "${localCallConfig.comPort}"                  # منفذ السيريال الاتصال
SQLITE_DB_PATH = r"${localCallConfig.sqlitePath}" # مسار قاعدة بيانات ملفات المرضى
STREAMLIT_SERVER_URL = "http://localhost:${localCallConfig.localPort}/trigger_call" # رابط الاستماع المحلي للواجهة

# إعدادات الرسائل المجدولة الآلية
SMS_SEND_TIME = "${localCallConfig.smsTime}" # وقت الإرسال المحدد تلقائياً بالعيادة (مثلاً: "20:00")
SMS_TEMPLATE = """${localCallConfig.smsTemplate}"""
SMS_ENABLED = ${localCallConfig.smsEnabled ? "True" : "False"} # تفعيل التذكير الآلي

# قفل التزامن لمنع تصادم منفذ السيريال COM (Port Conflict Lock)
serial_lock = threading.Lock()
shared_serial = None
last_sms_sent_date = "" # لتفادي تكرار إرسال الرسائل في نفس اليوم

def search_patient_by_phone(phone):
    """البحث السريع في قاعدة بيانات العيادة بمطابقة آخر 9 أرقام لضمان السرعة والدقة"""
    clean_num = "".join(filter(str.isdigit, phone))
    if len(clean_num) > 9:
        last_9 = clean_num[-9:]
    else:
        last_9 = clean_num
        
    if not os.path.exists(SQLITE_DB_PATH):
        print(f"⚠️ ملف قاعدة البيانات غير موجود بالمسار المحدد: {SQLITE_DB_PATH}")
        return None
        
    try:
        conn = sqlite3.connect(SQLITE_DB_PATH)
        cursor = conn.cursor()
        cursor.execute(
            "SELECT name, id FROM patients WHERE phone LIKE ? OR phone LIKE ?", 
            ('%' + last_9, '%' + phone)
        )
        row = cursor.fetchone()
        conn.close()
        if row:
            return {"name": row[0], "id": row[1]}
    except Exception as e:
        print(f"❌ خطأ في الاستعلام عن المريض: {e}")
    return None

def trigger_ui_update(phone_number, patient_info=None):
    """إرسال إشارة الـ Trigger لمخدم Streamlit بهدف تحديث الشاشة فوراً وإظهار ملف المريض"""
    name = patient_info["name"] if patient_info else "مريض جديد أو غير مسجل بالعيادة"
    patient_id = patient_info["id"] if patient_info else "new"
    
    payload = {
        "incoming_number": phone_number,
        "patient_name": name,
        "patient_id": patient_id,
        "timestamp": time.time()
    }
    
    try:
        res = requests.post(STREAMLIT_SERVER_URL, json=payload, timeout=3)
        if res.status_code == 200:
            print(f"🔔 [نجاح] أرسل إشعاراً فورياً للبرنامج! المتصل: {name} ({phone_number})")
        else:
            print(f"⚠️ البرنامج استجاب بالرمز: {res.status_code}")
    except Exception as e:
        print(f"💻 فشل إرسال الإشعار للواجهة. تأكد من تشغيل مخدم المكالمات المحلي لـ Streamlit على المنفذ {STREAMLIT_SERVER_URL} ({e})")

# =====================================================================
# نظام إرسال الرسائل SMS تلقائياً عبر منفذ السيريال (AT Commands)
# =====================================================================
def send_at_sms(phone_number, message_text):
    """إرسال رسالة نصية قصيرة SMS آمنة ومباشرة مع معالجة حصرية لتضارب المنفذ المفتوح"""
    global shared_serial
    clean_phone = "".join(filter(lambda x: x.isdigit() or x == "+", phone_number.strip()))
    
    print(f"📡 [مجدول الرسائل] محاولة إرسال SMS إلى {clean_phone}...")
    
    # حجز وقفل منفذ السيريال لضمان عدم حدوث تضارب Port Conflict
    with serial_lock:
        print("🔒 تم حجز قفل السيريال لمنع تداخل الاستماع للمكالمات أثناء إرسال الـ SMS...")
        local_ser = None
        
        # إذا كان المنفذ مستخدما من قبل كاشف المتصل، نستخدمه مباشرة، وإلا نفتحه ونغلقه
        try:
            if shared_serial and shared_serial.is_open:
                local_ser = shared_serial
            else:
                import serial
                local_ser = serial.Serial(COM_PORT, 9600, timeout=3)
                
            # إرسال كود فحص استجابة الهاتف / المودم
            local_ser.write(b"AT\\r\\n")
            time.sleep(0.5)
            response = local_ser.read(local_ser.in_waiting).decode('utf-8', errors='ignore')
            print(f"💬 استجابة AT الأولى: {response.strip()}")
            
            # تهيئة لنمط النصوص القصير (SMS Text Mode)
            local_ser.write(b"AT+CMGF=1\\r\\n")
            time.sleep(0.5)
            
            # تعيين الترميز لـ GSM أو UTF-8 حسب لغة الرسالة لدعم العربية
            local_ser.write(b"AT+CSCS=\\"GSM\\"\\r\\n")
            time.sleep(0.5)
            
            # أمر إرسال الرسالة للرقم المستهدف
            cmd = f'AT+CMGS="{clean_phone}"\\r\\n'
            local_ser.write(cmd.encode('utf-8'))
            time.sleep(0.8)
            
            # إرسال نص الرسالة متبوعاً بمفتاح الإدخال Ctrl+Z (أو \\x1a بنظام الأسكي ASCII)
            local_ser.write(message_text.encode('utf-8') + b"\\x1a")
            time.sleep(3.0) # فترة كافية لكي ترسل الشبكة الرسالة بنجاح
            
            final_res = local_ser.read(local_ser.in_waiting).decode('utf-8', errors='ignore')
            print(f"✉️ نتيجة إرسال الرسالة للهاتف المتصل: {final_res.strip()}")
            
            if "OK" in final_res or "+CMGS:" in final_res:
                print(f"✅ تم إرسال رسالة التذكير بنجاح للمريض: {clean_phone}")
                return True
            else:
                print(f"⚠️ فشل التسليم المباشر عبر المودم لكن تم استدعاء الأمر. رد المودم: {final_res}")
                return False
                
        except Exception as e:
            print(f"❌ خطأ تقني في إرسال الرسالة عبر منفذ السيريال {COM_PORT}: {e}")
            return False
        finally:
            # إذا فتحنا المنفذ محلياً ومؤقتاً للـ SMS، نقوم بإغلاقه لكي يتاح لغيره
            if not shared_serial and local_ser:
                local_ser.close()
            print("🔓 تم إلغاء حجز القفل السلس لمنفذ COM ليعود كاشف المتصل للعمل فورا!")

def check_and_dispatch_reminders():
    """البحث الفوري عن المرضى الذين لديهم موعد غداً وإرسال الرسائل لهم"""
    print("⏰ [مجدول الرسائل] جاري فحص مواعيد اليوم الموالي من قاعدة البيانات...")
    if not os.path.exists(SQLITE_DB_PATH):
        print(f"⚠️ ملف قاعدة البيانات للعيادة غير موجود: {SQLITE_DB_PATH}")
        return
        
    try:
        conn = sqlite3.connect(SQLITE_DB_PATH)
        cursor = conn.cursor()
        
        # استعلام مرن للبحث عن المواعيد للغد (يتوافق مع تسميات قاعدة بيانات الدكتور بن شرقي)
        try:
            # نحاول أولاً هيكل المواعيد المقترح (name, phone, time)
            cursor.execute(
                "SELECT name, phone, time FROM appointments WHERE date = DATE('now', '+1 day')"
            )
            appointments = cursor.fetchall()
        except sqlite3.OperationalError:
            # تجربة أسماء حقول بديلة شائعة في قاعدة البيانات لتفادي أي عطل
            try:
                cursor.execute(
                    "SELECT patient_name, phone, appointment_time FROM appointments WHERE appointment_date = DATE('now', '+1 day')"
                )
                appointments = cursor.fetchall()
            except sqlite3.OperationalError as db_ex:
                print(f"⚠️ تفقد حقول جدول المواعيد بملف SQLite. خطأ: {db_ex}")
                conn.close()
                return

        conn.close()
        
        if not appointments:
            print("📭 لا توجد مواعيد مسجلة ليوم غد لإرسال تذكيرات.")
            return
            
        print(f"📝 تم رصد {len(appointments)} موعداً مسجلاً للغد. جاري بدء دورة الإرسال التلقائي...")
        
        for name, phone, app_time in appointments:
            if not phone:
                continue
                
            # تعويض المتغيرات الذكية داخل تصميم الرسالة المدخل بالعيادة
            formatted_message = SMS_TEMPLATE.format(patient_name=name, appointment_time=app_time)
            
            # إرسال الرسالة عبر المنفذ التشاركي بشكل آمن جداً
            send_at_sms(phone, formatted_message)
            time.sleep(2.0) # انتظار قليل بين الرسائل لمنع الضغط والتعليق
            
    except Exception as e:
        print(f"❌ خطأ غير متوقع في فحص وإرسال المواعيد: {e}")

def run_scheduler_loop():
    """مجدل زمني صامت يراقب الوقت كل دقيقة ويعرف متى يحين موعد الإرسال المتفق عليه"""
    global last_sms_sent_date
    print(f"🕒 مجدول التذكير اليومي التلقائي نشط ومستعد للإرسال يومياً عند الساعة: {SMS_SEND_TIME}")
    
    while True:
        if not SMS_ENABLED:
            time.sleep(30)
            continue
            
        now = datetime.now()
        current_time_str = now.strftime("%H:%M")
        current_date_str = now.strftime("%Y-%m-%d")
        
        # مطابقة الساعة الحالية مع وقت الإرسال المختار، وضمان عدم التكرار لنفس اليوم
        if current_time_str == SMS_SEND_TIME and last_sms_sent_date != current_date_str:
            print(f"🔔 [تنبيه زمني] حان وقت الإرسال التلقائي اليومي مسبق الضبط ({SMS_SEND_TIME})!")
            check_and_dispatch_reminders()
            last_sms_sent_date = current_date_str
            
        time.sleep(20) # فحص متكرر مريح للمعالج

# =====================================================================
# دوال ومستمعات كاشف الأرقام (الخيار الثاني)
# =====================================================================
def start_adb_listener():
    """الاستماع الفوري للمكالمات وتكشيف رنين هاتف الأندرويد الموصول بالـ USB"""
    print("🚀 جاري بدء الاستماع للمكالمات عبر ADB للأندرويد...")
    print(f"📂 مسار الـ ADB المستعمل: {ADB_EXECUTABLE}")
    
    try:
        output = subprocess.check_output([ADB_EXECUTABLE, "devices"]).decode('utf-8')
        print(f"📱 الأجهزة النشطة الموصولة:\\n{output}")
        if "device" not in output.split('\\n')[1]:
            print("⚠️ تنبيه: لم نرصد هاتفاً متصلاً بحالة نشطة! يرجى الاستمرار بالتجربة أو تفعيل تصحيح USB بالهاتف.")
    except Exception as e:
        print(f"🚫 خطأ في تشغيل ADB: {e}. يرجى التحقق من صحة المسار الموصى به.")
        return

    logcat_cmd = [ADB_EXECUTABLE, "shell", "logcat", "-b", "events", "-v", "raw", "PhoneStateListener:S", "*:I"]
    if DEVICE_ID and DEVICE_ID != "auto":
        logcat_cmd.insert(1, "-s")
        logcat_cmd.insert(2, DEVICE_ID)
        
    process = subprocess.Popen(logcat_cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    
    print("🟢 مستمع المكالمات (الأندرويد) يعمل حالياً في الخلفية بنجاح...")
    number_pattern = re.compile(r"incoming_number=([^,\\s\\)]+)")
    
    for line in iter(process.stdout.readline, ""):
        if "RINGING" in line or "phone_state" in line:
            print(f"📞 رنين هاتف نشط... تفاصيل: {line.strip()}")
            matches = number_pattern.findall(line)
            if matches:
                phone = matches[0].strip()
                print(f"📱 تم استخلاص رقم المتصل: {phone}")
                info = search_patient_by_phone(phone)
                trigger_ui_update(phone, info)
            else:
                try:
                    dumpsys = subprocess.check_output([ADB_EXECUTABLE, "shell", "dumpsys", "telecom"]).decode('utf-8')
                    numbers = re.findall(r"tel:([+0-9]+)", dumpsys)
                    if numbers:
                        phone = numbers[0]
                        print(f"📱 رقم المتصل البديل: {phone}")
                        info = search_patient_by_phone(phone)
                        trigger_ui_update(phone, info)
                except Exception as ex:
                    pass

def start_serial_listener():
    """الاستماع للمكالمات عبر منفذ COM Serial أو Bluetooth Modem"""
    import serial
    global shared_serial
    print(f"🔌 جاري بدء الاستماع لمنفذ السيريال: {COM_PORT} بسرعة 9600...")
    
    try:
        # نقوم بفتح المنفذ وتثبيته كمتغير عام مع قفل الماوتكس لمنع التعارض مع SMS
        with serial_lock:
            shared_serial = serial.Serial(COM_PORT, 9600, timeout=1)
            shared_serial.write(b"AT+VCID=1\\r\\n") 
            time.sleep(0.5)
            shared_serial.write(b"AT#CID=1\\r\\n")
        
        print("🟢 مستمع السيريال COM يعمل بالخلفية الآن تزامناً مع قفل التصادم الآمن...")
        
        while True:
            # استخدام قفل تسيير المنفذ للتأكد من عدم محاولة إرسال SMS بنفس اللحظة
            with serial_lock:
                if shared_serial and shared_serial.is_open and shared_serial.in_waiting > 0:
                    line = shared_serial.readline().decode('utf-8', errors='ignore').strip()
                    if "RING" in line or "NMBR" in line:
                        print(f"📁 إشارة سيريال واردة: {line}")
                        if "NMBR" in line:
                            parts = line.split("=")
                            if len(parts) > 1:
                                phone = parts[1].strip()
                                print(f"📱 رقم الهاتف المستخلص: {phone}")
                                info = search_patient_by_phone(phone)
                                trigger_ui_update(phone, info)
            time.sleep(0.1)
    except Exception as e:
        print(f"❌ خطأ فادح بالاتصال بمنفذ COM {COM_PORT}: {e}")

if __name__ == "__main__":
    # تشغيل مجدول الرسائل اليومية في خيط منفصل ومستقل (Background Thread Scheduler)
    scheduler_thread = threading.Thread(target=run_scheduler_loop, daemon=True)
    scheduler_thread.start()
    
    # تشغيل مستمع كاشف الأرقام والمكالمات في الخيط الرئيسي
    if CONNECTION_METHOD == "adb":
        start_adb_listener()
    else:
        start_serial_listener()
`;

  const _handleCopyCallCode = () => {
    navigator.clipboard.writeText(clickToCallPythonCode);
    setIsCallCodeCopied(true);
    setTimeout(() => setIsCallCodeCopied(false), 2000);
  };

  const handleCopyDaemonCode = () => {
    navigator.clipboard.writeText(localCallDaemonPythonCode);
    setIsDaemonCodeCopied(true);
    setTimeout(() => setIsDaemonCodeCopied(false), 2000);
  };

  const innerContent = (
    <div 
      className={isInline
        ? 'w-full flex flex-col text-start space-y-5'
        : 'bg-white w-full flex flex-col overflow-hidden text-start max-w-2xl'
      }
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      {!isInline && (
        <div className="p-6 sm:p-8 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-sky-500 text-white rounded-2xl flex items-center justify-center shadow-xl shadow-sky-200 shrink-0">
              <Cloud size={24} />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-800 tracking-tight">Configuration Services Google</h3>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">المزامنة السحابية وإدارة المواعيد</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-10 h-10 bg-white hover:bg-slate-100 text-slate-500 rounded-xl flex items-center justify-center border border-slate-100 transition-all active:scale-95 shadow-sm"
          >
            <X size={20} />
          </button>
        </div>
      )}

            {/* Navigation Tabs */}
            <div className={isInline
              ? "px-4 bg-white border border-slate-200/90 rounded-2xl flex gap-4 overflow-x-auto shrink-0 shadow-2xs"
              : "px-6 sm:px-8 border-b border-slate-100 flex gap-4 bg-slate-50 shrink-0"
            }>
              <button
                onClick={() => setActiveTab('contacts')}
                className={`py-3 px-1 text-xs font-black uppercase tracking-widest border-b-2 transition-all cursor-pointer ${
                  activeTab === 'contacts'
                    ? 'border-sky-500 text-sky-600 font-black'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Google Contacts
              </button>
              <button
                onClick={() => setActiveTab('calendar')}
                className={`py-3 px-1 text-xs font-black uppercase tracking-widest border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'calendar'
                    ? 'border-sky-500 text-sky-600 font-black'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                <Calendar size={13} />
                <span>Google Calendar (Python-Streamlit)</span>
              </button>
              <button
                onClick={() => setActiveTab('click_to_call')}
                className={`py-3 px-1 text-xs font-black uppercase tracking-widest border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'click_to_call'
                    ? 'border-sky-500 text-sky-600 font-black'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                <Phone size={13} />
                <span>اتصال ذكي (Click-to-Call)</span>
              </button>
              <button
                onClick={() => setActiveTab('google_login')}
                className={`py-3 px-1 text-xs font-black uppercase tracking-widest border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'google_login'
                    ? 'border-sky-500 text-sky-600 font-black'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                <Shield size={13} />
                <span>Connexion Google (OAuth 2.0)</span>
              </button>
            </div>

            {/* Content info */}
            <div className={isInline ? "w-full space-y-6" : "flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 max-h-[70vh] custom-scrollbar"}>
              {activeTab === 'contacts' && (
                <>
                  {window.self !== window.top && (
                <div className="bg-amber-50 rounded-3xl p-5 border border-amber-200 text-xs text-amber-800 leading-relaxed flex flex-col gap-2">
                  <div className="flex items-center gap-2 font-black text-amber-900">
                    <span>⚠️</span>
                    <span>ATTENTION : Mode Aperçu détecté (iFrame)</span>
                  </div>
                  <p>
                    Les navigateurs bloquent l'affichage des fenêtres (popups) d'authentification Google au sein des iFrames pour des raisons de sécurité.
                  </p>
                  <p className="font-semibold underline text-amber-900">
                    Pour pouvoir vous connecter, veuillez cliquer sur le bouton "Ouvrir dans un nouvel onglet" tout en haut à droite de l'écran AI Studio, ou accédez au lien direct de développement pour terminer votre configuration.
                  </p>
                </div>
              )}

              <div className="bg-sky-50/50 rounded-2xl p-4 border border-sky-100 text-xs text-sky-800 leading-relaxed flex items-start gap-3">
                <Shield className="shrink-0 mt-0.5 text-sky-600" size={16} />
                <p>
                  Ce module vous permet de lier vos patients à vos contacts Google Contacts de façon entièrement décentralisée et sécurisée. Vos identifiants Google sont enregistrés localement sur votre navigateur (hors-ligne). Aucun mot de passe ni clé n'est conservé sur nos serveurs.
                </p>
              </div>

              {/* API and Client Settings */}
              <div className="space-y-4">
                <h4 className="text-xs font-black uppercase tracking-widest text-slate-400">Configuration API Google</h4>
                
                {/* Client ID */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-700 px-1">
                    Google OAuth Client ID
                  </label>
                  <input
                    type="text"
                    value={localConfig.clientId}
                    onChange={(e) => saveConfig({ ...localConfig, clientId: e.target.value })}
                    placeholder="xxxxxxxx.apps.googleusercontent.com"
                    className="w-full px-4 py-3 bg-white border-2 border-slate-200/80 hover:border-slate-300 focus:border-sky-500 text-slate-700 rounded-2xl font-semibold text-xs outline-none transition-all placeholder:text-slate-300"
                  />
                </div>

                {/* API Key */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-700 px-1 flex items-center justify-between">
                    <span>Google API Key (Optionnel)</span>
                    <button 
                      type="button" 
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="text-[9px] text-sky-600 hover:underline uppercase tracking-wider"
                    >
                      {showApiKey ? "Masquer" : "Afficher"}
                    </button>
                  </label>
                  <div className="relative">
                    <input
                      type={showApiKey ? "text" : "password"}
                      value={localConfig.apiKey}
                      onChange={(e) => saveConfig({ ...localConfig, apiKey: e.target.value })}
                      placeholder="AIzaSy..."
                      className="w-full pl-4 pr-12 py-3 bg-white border-2 border-slate-200/80 hover:border-slate-300 focus:border-sky-500 text-slate-700 rounded-2xl font-semibold text-xs outline-none transition-all placeholder:text-slate-300"
                    />
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                    </div>
                  </div>
                </div>

                {/* Toggle help on credentials */}
                <div>
                  <button 
                    type="button"
                    onClick={() => setShowHelp(!showHelp)}
                    className="text-xs text-sky-600 hover:-translate-y-0.5 transition-transform flex items-center gap-1.5 font-bold"
                  >
                    <HelpCircle size={15} />
                    <span>Comment obtenir ces informations ? (Documentation)</span>
                  </button>

                  <AnimatePresence>
                    {showHelp && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden mt-3"
                      >
                        <div className="bg-slate-50 p-4 rounded-2xl text-[11px] text-slate-600 space-y-2 border border-slate-100 leading-relaxed">
                          <p>Pour synchroniser vos contacts, configurez une application sur la <strong>Google Cloud Console</strong> :</p>
                          <ol className="list-decimal pl-5 space-y-1">
                            <li>Allez sur le site <a href="https://console.cloud.google.com" target="_blank" rel="noreferrer" className="text-sky-600 underline font-bold">Google Cloud Console</a>.</li>
                            <li>Créez un nouveau projet "Clinique".</li>
                            <li>Allez à <strong>API et Services</strong> et activez l'API : <strong>Google People API</strong>.</li>
                            <li>Configurez l'écran d'autorisation <strong>OAuth Consent Screen</strong> en mode "Externe" ou "Interne" (selon votre espace Workspace).</li>
                            <li>Allez à l'onglet <strong>Identifiants</strong>, créez un identifiant de type <strong>ID client OAuth</strong> (de type Web Application).</li>
                            <li>Ajoutez l'URL de votre application aux <strong>Origines JavaScript autorisées</strong> (Authorized JavaScript origins).</li>
                          </ol>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* OAuth Authentication Button */}
              <div className="bg-white rounded-[2rem] p-6 border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-black text-slate-800">État de la connexion Google</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <div className={`w-2.5 h-2.5 rounded-full ${isTokenValid ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`} />
                    <span className="text-xs font-bold text-slate-500">
                      {isTokenValid 
                        ? `Connecté - Valide jusqu'à : ${new Date(localConfig.tokenExpiry!).toLocaleTimeString()}`
                        : "Non connecté à votre Google Account"
                      }
                    </span>
                  </div>
                </div>

                {isTokenValid ? (
                  <button 
                    onClick={handleDisconnectGoogle}
                    className="bg-white border-2 border-slate-200 text-slate-600 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-sm hover:bg-slate-50 hover:border-slate-300 active:scale-95 transition-all"
                  >
                    <LogOut size={14} />
                    <span>Se déconnecter</span>
                  </button>
                ) : (
                  <button 
                    onClick={handleConnectGoogle}
                    className="bg-sky-500 hover:bg-sky-600 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-sky-200 active:scale-95 transition-all"
                  >
                    <LogIn size={14} />
                    <span>Se connecter avec Google</span>
                  </button>
                )}
              </div>

              {/* Saisie Manuelle du Jeton (Pour contourner l'iframe ou test rapide) */}
              <div className="bg-white rounded-[2rem] p-6 border border-slate-200/90 shadow-2xs space-y-3">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-widest text-slate-400">Saisie Manuelle du Jeton (Optionnel / Débogage)</h4>
                  <p className="text-[10px] font-semibold text-slate-400 mt-1">
                    Si le bouton "Se connecter avec Google" ne s'ouvre pas (bloqué par l'iframe ou par un anti-pop-up), vous pouvez coller ici un jeton d'accès Google (OAuth Access Token) généré depuis l'OAuth Playground ou votre console pour tester immédiatement la synchronisation.
                  </p>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={manualToken}
                    onChange={(e) => setManualToken(e.target.value)}
                    placeholder="ya29.a0Acvmd..."
                    className="flex-1 px-4 py-2.5 bg-white border-2 border-slate-100 hover:border-slate-200 focus:border-sky-500 text-slate-700 rounded-xl font-mono text-xs outline-none transition-all placeholder:text-slate-300"
                  />
                  <button
                    onClick={() => {
                      if (!manualToken.trim()) {
                        onShowToast({ show: true, message: "Veuillez entrer un jeton valide", type: 'warning' });
                        return;
                      }
                      const expiry = Date.now() + 3600 * 1000; // 1 heure
                      const updated = {
                        ...localConfig,
                        accessToken: manualToken.trim(),
                        tokenExpiry: expiry
                      };
                      saveConfig(updated);
                      setManualToken('');
                      onShowToast({ show: true, message: "Jeton d'accès manuel enregistré avec succès !", type: 'success' });
                    }}
                    className="bg-sky-500 hover:bg-sky-600 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider shadow-md hover:shadow-lg transition-all active:scale-95 shrink-0"
                  >
                    Appliquer
                  </button>
                </div>
              </div>

              {/* Sync controls */}
              <div className="space-y-4">
                <h4 className="text-xs font-black uppercase tracking-widest text-slate-400">Options de synchronisation</h4>
                
                {/* Enable Synchronization Toggle */}
                <div className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
                  <div>
                    <h5 className="text-xs font-black text-slate-800">Activer la synchronisation</h5>
                    <p className="text-[10px] font-bold text-slate-400 mt-0.5">Autoriser le système à lier les données d'adresse</p>
                  </div>
                  <button
                    onClick={handleToggleSync}
                    className={`w-12 h-6 rounded-full p-1 transition-all duration-300 ${localConfig.syncEnabled ? "bg-emerald-500" : "bg-slate-200"}`}
                  >
                    <div className={`w-4 h-4 rounded-full bg-white transition-all duration-300 shadow-sm ${localConfig.syncEnabled ? "translate-x-6" : "translate-x-0"}`} />
                  </button>
                </div>

                {/* Real-time synchronization toggle */}
                <div className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
                  <div>
                    <h5 className="text-xs font-black text-slate-800">Synchronisation automatique à la création</h5>
                    <p className="text-[10px] font-bold text-slate-400 mt-0.5">Pousser automatiquement le patient vers Google Contacts à l'enregistrement</p>
                  </div>
                  <button
                    onClick={handleToggleAutoSync}
                    className={`w-12 h-6 rounded-full p-1 transition-all duration-300 ${localConfig.autoSync ? "bg-emerald-500" : "bg-slate-200"}`}
                  >
                    <div className={`w-4 h-4 rounded-full bg-white transition-all duration-300 shadow-sm ${localConfig.autoSync ? "translate-x-6" : "translate-x-0"}`} />
                  </button>
                </div>
              </div>

              {/* Bulk sync area */}
              {isTokenValid && (
                <div className="p-6 bg-white border border-slate-200/90 shadow-2xs rounded-[2rem] space-y-4">
                  <div>
                    <h4 className="text-sm font-black text-slate-800">Mise à jour en bloc</h4>
                    <p className="text-xs font-bold text-slate-400 mt-0.5">Synchronise l'ensemble des fiches patients existantes de votre clinique vers vos contacts Google.</p>
                  </div>

                  {isBulkSyncing ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                        <span className="flex items-center gap-2">
                          <Loader2 className="animate-spin text-sky-500" size={14} />
                          En cours de traitement...
                        </span>
                        <span>{syncProgress.current} / {syncProgress.total}</span>
                      </div>
                      
                      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div 
                          className="bg-sky-500 h-full transition-all duration-200"
                          style={{ width: `${(syncProgress.current / syncProgress.total) * 100}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                        <span className="text-emerald-600">✔ Classés : {syncProgress.success}</span>
                        <span className="text-rose-500">✘ Échecs : {syncProgress.error}</span>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={handleBulkSync}
                      className="w-full bg-white hover:bg-slate-100 active:scale-95 text-slate-700 py-3 rounded-2xl text-xs font-black uppercase tracking-widest border-2 border-slate-200 shadow-sm transition-all flex items-center justify-center gap-2"
                    >
                      <RefreshCw size={14} />
                      <span>Lancer la synchronisation des patients existants</span>
                    </button>
                  )}
                </div>
              )}

              {/* Google Contacts Silent Background/Offline Sync Section */}
              <div className="p-6 bg-sky-50/40 border border-sky-100 rounded-[2rem] space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-sky-600 text-white rounded-xl flex items-center justify-center shadow-md shadow-sky-150">
                      <Phone size={20} />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-800 text-right font-sans">Mox / المزامنة الخلفية للهواتف (Google Contacts)</h4>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">تزامن صامت وسلس ومستمر مع الهواتف الذكية</p>
                    </div>
                  </div>
                  <div>
                    {offlineContactsConfig.enabled ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-sky-100 text-sky-800 rounded-full text-[10px] font-black uppercase tracking-wider">
                        <span className="w-1.5 h-1.5 bg-sky-600 rounded-full animate-ping" />
                        <span>نشط تلقائياً</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-0.5 bg-slate-100 text-slate-500 rounded-full text-[10px] font-black uppercase tracking-wider">
                        <span>غير مفعّل</span>
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-650 leading-relaxed font-semibold">
                  تتيح لك هذه الميزة إرسال ومزامنة أرقام هواتف المرضى المسجلين تلقائياً وبصمت في الخلفية إلى حساب جهات الاتصال بقوقل الخاص بالعيادة، لتظهر الأسماء فوراً على هاتفك الأندرويد عند تلقي أي اتصال، دون الحاجة للقيام بالنسخ اليدوي.
                </p>

                {/* Interactive guide button and guide body in Arabic */}
                <div className="border border-sky-150 rounded-2xl overflow-hidden bg-white/45 shadow-sm shadow-sky-50">
                  <button
                    type="button"
                    onClick={() => setShowContactsGuide(!showContactsGuide)}
                    className="w-full flex items-center justify-between p-4 text-sky-900 font-extrabold text-xs hover:bg-sky-50/80 transition-all text-right cursor-pointer"
                    style={{ direction: 'rtl' }}
                  >
                    <div className="flex items-center gap-2">
                       <HelpCircle size={16} className="text-sky-650" />
                       <span className="text-sm font-black">⚙️ دليل تشغيل وتفعيل مزامنة أرقام الهواتف التلقائية (اطّلع على الخطوات بالتفصيل)</span>
                    </div>
                    <span className="text-sky-700 text-[11px] font-black tracking-wider">
                      {showContactsGuide ? 'إخفاء الدليل ▲' : 'عرض الدليل ▼'}
                    </span>
                  </button>

                  <AnimatePresence>
                    {showContactsGuide && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="border-t border-sky-50 p-5 space-y-5 text-right overflow-hidden text-xs text-slate-700 leading-relaxed"
                        style={{ direction: 'rtl' }}
                      >
                        {/* Step 1: Create OAuth Credentials */}
                        <div className="space-y-2">
                          <h5 className="font-extrabold text-sky-900 border-b border-dashed border-sky-100 pb-1 flex items-center justify-between">
                            <span>1. إنشاء مشروع جديد وتفعيل الـ API وتوليد رموز الوصول (Client ID & Client Secret):</span>
                            <span className="text-[10px] px-2 py-0.5 bg-sky-50 text-sky-800 rounded font-bold">مجاني وآمن 100%</span>
                          </h5>
                          <p className="text-slate-500 font-semibold">
                            يقوم تطبيق قوقل بمثابة البوابة الآمنة التي تسمح فقط وعبر تشفير تام لبياناتك بالانتقال صامتاً إلى جهات الاتصال الخاصة بك دون إشراك أي طرف خارجي:
                          </p>
                          <ul className="list-decimal list-inside space-y-2 pr-1 font-semibold text-slate-600">
                            <li>
                              ادخل إلى منصة مطوري قوقل: <a href="https://console.cloud.google.com" target="_blank" rel="noreferrer" className="text-sky-600 font-bold underline hover:text-sky-800">console.cloud.google.com</a> وسجل الدخول بحساب العيادة.
                            </li>
                            <li>
                              أنشئ مشروعاً جديداً وقم بتسميته مثلاً <span className="text-slate-800 font-extrabold">"Saned DZ Contacts Sync"</span>.
                            </li>
                            <li>
                              اذهب إلى قائمة الخدمات الجانبية ➜ اذهب لمكتبة الـ APIs الشهيرة بـ <span className="text-slate-850 font-bold">Library</span> ابحث عن خدمة <span className="font-mono text-sky-750 font-bold text-sm">"Google People API"</span> واضغط على زر تفعيل (<span className="text-slate-850 font-bold">Enable</span>).
                            </li>
                            <li>
                              اذهب إلى تبويب <span className="text-slate-850 font-bold">OAuth Consent Screen</span>، اختر النوع <span className="text-slate-850 font-bold">External</span>، وفي خطوة النطاقات (Scopes) أضف نطاق الوصول الخاص بالأسماء:
                              <div className="bg-slate-100 p-2 rounded-xl text-center font-mono text-[11.5px] text-slate-800 mt-1 select-all border border-slate-200" style={{ direction: 'ltr' }}>
                                https://www.googleapis.com/auth/contacts
                              </div>
                            </li>
                            <li>
                              اذهب إلى تبويب بيانات الاعتماد <span className="text-slate-850 font-bold">Credentials</span>، اضغط على زر <span className="text-slate-850 font-bold">Create Credentials</span> ثم اختر <span className="text-slate-850 font-bold">OAuth Client ID</span>.
                            </li>
                            <li>
                              حدد نوع التطبيق على أنه <span className="text-slate-850 font-bold">Desktop App (تطبيق كمبيوتر)</span> ثم اضغط إنشاء.
                            </li>
                            <li>
                              انسخ الرمز الطويل المتولد <span className="text-sky-950 font-black">Client ID</span> والصقه في الخانة المخصصة له بالأسفل.
                            </li>
                            <li>
                              انسخ الرمز السري <span className="text-sky-950 font-black">Client Secret</span> والصقه في الخانة المخصصة له بالأسفل.
                            </li>
                          </ul>
                        </div>

                        {/* Step 2: Extract Refresh Token */}
                        <div className="space-y-2 pt-3 border-t border-slate-100">
                          <h5 className="font-extrabold text-sky-900 border-b border-dashed border-sky-100 pb-1 font-black">
                            2. استخراج رمز التحديث المستمر المستدام (Google Refresh Token):
                          </h5>
                          <p className="text-slate-500 font-semibold">
                            مفتاح التحديث (<span className="font-mono">Refresh Token</span>) هو الرمز السحري الدائم الذي يسمح لمزامن العيادة في الخلفية بالعمل المستمر ورفع التحديثات فوراً في أي وقت حتى وإن كان المتصفح والبرنامج مغلقين تماماً:
                          </p>
                          <ul className="list-decimal list-inside space-y-2 pr-1 font-semibold text-slate-600">
                            <li>
                              افتح منصة قوقل الرسمية لتوليد رموز الاتصال الآمنة: <a href="https://developers.google.com/oauthplayground" target="_blank" rel="noreferrer" className="text-sky-600 font-bold underline hover:text-sky-850">developers.google.com/oauthplayground</a>.
                            </li>
                            <li>
                              اضغط على أيقونة الترس (<span className="text-slate-800 font-extrabold">Settings</span>) الموجودة بالركن الأيمن العلوي من الصفحة.
                            </li>
                            <li>
                              قم بتفعيل خيار <span className="text-slate-850 font-black">Use your own OAuth credentials</span>.
                            </li>
                            <li>
                              ضع كلاً من الـ <span className="text-slate-850 font-bold">OAuth Client ID</span> والـ <span className="text-slate-850 font-bold text-sm">OAuth Client Secret</span> اللذين قمت بنسخهما في الخطوة السابقة.
                            </li>
                            <li>
                              في الجانب الأيسر (Step 1)، اذهب لأسفل القائمة واكتب في حقل الإدخال اليدوي الخاص بالنطاق (your own scope) الرابط الآتي:
                              <div className="bg-slate-100 p-2 rounded-xl text-center font-mono text-[11.5px] text-slate-800 mt-1 select-all border border-slate-200" style={{ direction: 'ltr' }}>
                                https://www.googleapis.com/auth/contacts
                              </div>
                            </li>
                            <li>
                              اضغط على الزر الأزرق <span className="text-slate-850 font-bold">Authorize APIs</span>، وسيتم توجيهك لصفحة تسجيل دخول قوقل العادية. امنح تفعيل الدخول والموافقة على الأذون لمشروعك.
                            </li>
                            <li>
                              في خطوة تأكيد الرموز (Step 2) على اليسار، اضغط على زر <span className="text-white bg-sky-600 font-black px-2 py-1 rounded">Exchange authorization code for tokens</span>.
                            </li>
                            <li>
                              قم بنسخ الرمز المكتوب تحت حقل <span className="text-sky-950 font-extrabold">Refresh Token</span> (الذي يبدأ عادة بـ `1//` أو حروف عشوائية مشفرة) والصقه في الخانة بالأسفل.
                            </li>
                          </ul>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Form layout */}
                <form onSubmit={handleSaveOfflineContactsConfig} className="space-y-4 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Client ID */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                        <span>Google Contacts Client ID</span>
                        <span className="text-slate-400 cursor-help" title="Identifiant Client créé depuis la Google Cloud Console de votre clinique.">
                          <HelpCircle size={10} />
                        </span>
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: 5122-xyz.apps.googleusercontent.com"
                        value={offlineContactsConfig.client_id}
                        onChange={(e) => setOfflineContactsConfig({ ...offlineContactsConfig, client_id: e.target.value })}
                        className="w-full bg-white border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-200/50 py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-700 transition-all outline-none"
                      />
                      <div className="text-[10px] text-sky-800 bg-sky-100/50 px-3 py-1.5 rounded-xl font-bold mt-1 text-right leading-relaxed" style={{ direction: 'rtl' }}>
                        🔑 <span className="text-sky-955">ملاحظة سريعة:</span> احصل على هذا الرمز من <a href="https://console.cloud.google.com" target="_blank" rel="noreferrer" className="underline hover:text-sky-950">موقع مطوري قوقل</a> للمشروع الخاص لمزامنة جهات الاتصال.
                      </div>
                    </div>

                    {/* Client Secret */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                        <span>Google Contacts Client Secret</span>
                        <span className="text-slate-400 cursor-help" title="الكود السري لعميل جوجل الخاص بالعيادة لتأمين الاتصال والمزامنة لجهة قوقل">
                          <HelpCircle size={10} />
                        </span>
                      </label>
                      <div className="relative">
                        <input
                          type={showContactsSecret ? "text" : "password"}
                          placeholder="Ex: GOCSPX-..."
                          value={offlineContactsConfig.client_secret}
                          onChange={(e) => setOfflineContactsConfig({ ...offlineContactsConfig, client_secret: e.target.value })}
                          className="w-full bg-white border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-200/50 py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-700 transition-all outline-none pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowContactsSecret(!showContactsSecret)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer border-none bg-transparent"
                        >
                          {showContactsSecret ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                      <div className="text-[10px] text-sky-800 bg-sky-100/50 px-3 py-1.5 rounded-xl font-bold mt-1 text-right leading-relaxed" style={{ direction: 'rtl' }}>
                        🔒 هو الكود السري التابع لمعرّف العميل لضمان الاتصال المشفر والخاص بالعيادة.
                      </div>
                    </div>

                    {/* Refresh Token */}
                    <div className="flex flex-col gap-1 sm:col-span-2">
                      <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1 font-black">
                        <span>Google Refresh Token (رمز التحديث الدائم لحساب بجهات الاتصال)</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showContactsRefreshToken ? "text" : "password"}
                          placeholder="Ex: 1//06f_R..."
                          value={offlineContactsConfig.refresh_token}
                          onChange={(e) => setOfflineContactsConfig({ ...offlineContactsConfig, refresh_token: e.target.value })}
                          className="w-full bg-white border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-200/50 py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-700 transition-all outline-none pr-10 font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => setShowContactsRefreshToken(!showContactsRefreshToken)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer border-none bg-transparent"
                        >
                          {showContactsRefreshToken ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                      <div className="text-[10px] text-sky-850 bg-sky-100/50 px-3 py-1.5 rounded-xl font-bold mt-1 text-right leading-relaxed" style={{ direction: 'rtl' }}>
                        💡 <span className="text-sky-955">ملاحظة:</span> هذا هو الرمز الدائم المستخرج من أداة **Google OAuth Playground** والذي يتيح لمزامنة العيادة بالعمل الآمن والمستمر دون توقف.
                      </div>
                    </div>
                  </div>

                  {/* Toggle worker enabled */}
                  <div className="flex items-center justify-between p-4 bg-white rounded-2xl border border-sky-100/50 mt-4" style={{ direction: 'rtl' }}>
                    <div className="text-right">
                      <h5 className="font-extrabold text-xs text-sky-900">تفعيل المزامنة التلقائية الصامتة في الخلفية</h5>
                      <p className="text-[10px] font-bold text-slate-400 mt-0.5">عند تفعيل هذا الخيار، سيقوم النظام برصد المرضى وإرسالهم فوراً لجهات اتصال الهاتف</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOfflineContactsConfig({ ...offlineContactsConfig, enabled: !offlineContactsConfig.enabled })}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        offlineContactsConfig.enabled ? 'bg-sky-600' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          offlineContactsConfig.enabled ? 'translate-x-[-1.25rem]' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Form save button */}
                  <div className="flex items-center justify-end pt-2">
                    <button
                      type="submit"
                      disabled={isSavingContactsConfig}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer shadow-md shadow-sky-100 active:scale-95 transition-all"
                    >
                      {isSavingContactsConfig ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                      <span>💾 حفظ وإعداد جهات اتصال قوقل</span>
                    </button>
                  </div>
                </form>
              </div>
            </>
          )}

          {activeTab === 'calendar' && (
            <div className="space-y-6">
              {/* Introduction banner */}
              <div className="bg-sky-50/60 rounded-[2rem] p-6 border border-sky-100 text-xs text-sky-800 leading-relaxed flex items-start gap-4" style={{ direction: 'rtl' }}>
                <div className="w-10 h-10 bg-sky-500 text-white rounded-xl flex items-center justify-center shrink-0">
                  <Calendar size={20} />
                </div>
                <div className="space-y-1.5 text-right flex-1">
                  <h4 className="font-extrabold text-sm text-sky-950">دليل دمج واجهة Google Calendar API مع برنامج العيادة (Saned DZ)</h4>
                  <p className="text-slate-600 text-[11px] font-semibold leading-relaxed font-sans">
                    هذا الدليل يمنحك الأكواد البرمجية الكاملة والتوجيهات اللازمة لربط تطبيق العيادة المبرمج بـ <strong>Python و Streamlit</strong> مع تقويم قوقل لإدارة وحفظ مواعيد المرضى ومزامنتها تلقائياً مع الهواتف الذكية للأطباء مجاناً وبأعلى درجات الأمان.
                  </p>
                </div>
              </div>

              {/* Step By Step Guide Card in Arabic */}
              <div className="bg-slate-50 border border-slate-100 rounded-[2rem] p-6 space-y-6" style={{ direction: 'rtl' }}>
                <h4 className="text-sm font-black text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2">
                  <span>⚙️</span>
                  <span>أولاً: خطوات الإعداد والتفعيل على Google Cloud</span>
                </h4>
                
                <ul className="space-y-3.5 text-xs text-slate-600 font-semibold text-right list-decimal list-inside pr-1 leading-relaxed">
                  <li>
                    أنشئ حساباً وادخل إلى <a href="https://console.cloud.google.com" target="_blank" rel="noreferrer" className="text-sky-600 font-bold underline">منصة مطوري قوقل (Google Cloud Console)</a> باستخدام حساب Gmail الخاص بالعيادة.
                  </li>
                  <li>
                    أنشئ مشروعاً جديداً وقم بتسميته <strong>"Saned DZ Calendar Integration"</strong>.
                  </li>
                  <li>
                    قم بتفعيل واجهة <strong>Google Calendar API</strong> للمشروع عبر الذهاب إلى <strong>APIs & Services ➜ Enabled APIs & Services ➜ + Enable APIs & Services</strong> ثم ابحث عنها وفعّلها.
                  </li>
                  <li>
                    أنشئ حساب الخدمة <strong>Service Account</strong>: اذهب إلى <strong>IAM & Admin ➜ Service Accounts ➜ Create Service Account</strong> واكتب اسماً ثم اضغط <strong>Create</strong>.
                  </li>
                  <li>
                    <strong>توليد وتحميل مفتاح الـ JSON الأساسي:</strong> بعد إنشاء حساب الخدمة بنجاح، اضغط عليه، اذهب إلى تبويب <strong>Keys</strong>، اضغط <strong>Add Key ➜ Create New Key</strong> وحدد النوع <strong>JSON</strong>. سيتم تحميل ملف على كمبيوترك الشخصي تلقائياً.
                    <div className="bg-amber-50 rounded-xl p-3.5 border border-amber-200 text-amber-900 mt-2 text-[10.5px] leading-relaxed">
                      ⚠️ <strong>تنبيه هام للدكتور بن شرقي:</strong> قم بإعادة تسمية هذا الملف المحمّل ليصبح <strong className="font-mono bg-amber-100 px-1 rounded text-red-700">credentials.json</strong> وضعه في نفس المسار (المجلد الرئيسي) بجانب الكود المكتوب في بايثون وتطبيق Streamlit!
                    </div>
                  </li>
                  <li>
                    <strong>كيفية الحصول على Calendar ID:</strong> افتح موقع <a href="https://calendar.google.com" target="_blank" rel="noreferrer" className="text-sky-600 font-bold underline">Google Calendar</a> العادي، أنشئ تقويماً جديداً للعيادة أو اختر التقويم الحالي، اذهب إلى <strong>Settings and Sharing</strong>، مرر لأسفل حتى تجد قسم <strong>Integrate calendar</strong> وانسخ <strong>Calendar ID</strong> المكتوب هناك (يكون عادة على شكل إيميل مثل: <code className="font-mono bg-slate-150 px-1.5 py-0.5 rounded text-slate-705 text-[10.5px]">your-calendar@group.calendar.google.com</code>).
                  </li>
                </ul>
              </div>

              {/* Calendar Sharing Guide Card in Arabic */}
              <div className="bg-slate-50 border border-slate-100 rounded-[2rem] p-6 space-y-4" style={{ direction: 'rtl' }}>
                <h4 className="text-sm font-black text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2">
                  <span>📱</span>
                  <span>ثانياً: مشاركة التقويم لمشاهدة المواعيد الفورية على الهاتف الشخصي</span>
                </h4>
                
                <p className="text-xs text-slate-600 font-semibold leading-relaxed">
                  لكي يستطيع الطبيب رؤية المواعيد على هاتفه وتحميلها تلقائياً على تطبيق قوقل كلندر الشخصي بالهاتف:
                </p>

                <div className="space-y-3 font-semibold text-xs text-slate-600 text-right leading-relaxed font-sans">
                  <div className="p-3.5 bg-white border border-slate-150 rounded-2xl flex items-start gap-2.5">
                    <span className="text-emerald-500 mt-0.5">✔</span>
                    <p>
                      <strong>المشاركة مع حساب الخدمة (أساسي للإضافة):</strong> في إعدادات التقويم الخاص بالعيادة على قوقل، مرر لأسفل إلى قسم <strong>Share with specific people or groups</strong>، اضغط <strong>Add people</strong> واكتب حساب خدمة قوقل (وهو الإيميل الطويل المكتوب داخل ملف الـ <code className="font-mono bg-slate-100 text-slate-700 text-[10px] px-1 rounded">credentials.json</code>) واختر صلاحية <strong>Make changes to events</strong> ليمتلك كود بايثون صلاحية حجز وإضافة المواعيد.
                    </p>
                  </div>
                  <div className="p-3.5 bg-white border border-slate-150 rounded-2xl flex items-start gap-2.5">
                    <span className="text-emerald-500 mt-0.5">✔</span>
                    <p>
                      <strong>المشاركة مع حساب الطبيب (لمشاهدة المواعيد بالهاتف):</strong> في نفس القسم بالتقويم، اضغط <strong>Add people</strong> واكتب إيميل الطبيب الشخصي (Gmail) واختر صلاحية <strong>See all event details</strong>. سيقوم الطبيب لمرة واحدة فقط بفتح تطبيق Google Calendar على هاتفه، ثم الانتقال للإعدادات وتفعيل مربع الاختيار بجانب التقويم الجديد لتظهر عليه المواعيد فورياً وبكل تفاصيلها!
                    </p>
                  </div>
                </div>
              </div>

              {/* Suggestions guide based on nature of clinical visit in Arabic */}
              <div className="bg-slate-50 border border-slate-100 rounded-[2rem] p-6 space-y-4" style={{ direction: 'rtl' }}>
                <h4 className="text-sm font-black text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2">
                  <span>💡</span>
                  <span>ثالثاً: تلوين وتصنيف المواعيد بالرموز التعبيرية (Emojis) المقترحة</span>
                </h4>
                <p className="text-xs text-slate-600 font-semibold leading-relaxed">
                  طرحنا فكرة إرفاق رموز تعبيرية تلقائية تلائم نوعية الموعد وتسهل على الطبيب قراءة جدول المواعيد بلمحة سريعة ومثالية من شاشة الهاتف الذكي:
                </p>
                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div className="bg-white p-3 rounded-2xl border border-slate-150 text-right text-xs">
                    <span className="text-base mr-1">🦷</span> <strong>فحص / استشارة عامة</strong>
                  </div>
                  <div className="bg-white p-3 rounded-2xl border border-slate-150 text-right text-xs">
                    <span className="text-base mr-1">📥</span> <strong>علاج عصب / حشو الأسنان</strong>
                  </div>
                  <div className="bg-white p-3 rounded-2xl border border-slate-150 text-right text-xs">
                    <span className="text-base mr-1">✨</span> <strong>تبييض وتجميل الأسنان</strong>
                  </div>
                  <div className="bg-white p-3 rounded-2xl border border-slate-150 text-right text-xs">
                    <span className="text-base mr-1">💎</span> <strong>تقويم الأسنان ODF</strong>
                  </div>
                  <div className="bg-white p-3 rounded-2xl border border-slate-150 text-right text-xs">
                    <span className="text-base mr-1">🩺</span> <strong>جراحة الأسنان وزراعتها</strong>
                  </div>
                  <div className="bg-white p-3 rounded-2xl border border-slate-150 text-right text-xs">
                    <span className="text-base mr-1">⚠️</span> <strong className="text-rose-600">حالة طارئة ومستعجلة</strong>
                  </div>
                </div>
              </div>

              {/* Code demonstration panel carefully highlighted */}
              <div className="bg-slate-950 text-slate-100 rounded-[2.5rem] p-6 sm:p-8 space-y-6 relative border border-slate-800 shadow-xl" style={{ direction: 'rtl' }}>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                  <div className="text-right">
                    <h4 className="text-sm font-black text-white flex items-center gap-2 font-mono">
                      <span>📦</span>
                      <span>كود بايثون الكامل والمتكامل للتكامل البرمجي مع Streamlit</span>
                    </h4>
                    <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest font-mono">CODE INTEGRATION PYTHON (COMPATIBLE STREAMLIT)</p>
                  </div>
                  <button
                    onClick={handleCopyCode}
                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border shrink-0 flex items-center gap-1.5 ${
                      isCodeCopied 
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' 
                        : 'bg-white/10 hover:bg-white/20 border-white/20 text-white active:scale-95'
                    }`}
                    style={{ direction: 'ltr' }}
                  >
                    {isCodeCopied ? (
                      <>
                        <Check size={12} className="text-emerald-400" />
                        <span>CODE COPIÉ !</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span>COPIER LE CODE</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest block font-sans">1. تنصيب المكتبات البرمجية المطلوبة:</span>
                    <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl font-mono text-[11px] text-emerald-400 select-all text-left" style={{ direction: 'ltr' }}>
                      pip install google-auth google-api-python-client pandas streamlit
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest block font-sans">2. كود تطبيق بايثون المكتمل (app.py):</span>
                    <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
                      <pre className="p-4 overflow-x-auto text-[10.5px] font-mono text-slate-100 leading-relaxed text-left max-h-[400px] custom-scrollbar" style={{ direction: 'ltr', whiteSpace: 'pre' }}>
                        {pythonCode}
                      </pre>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'click_to_call' && (
            <div className="space-y-6" style={{ direction: 'rtl' }}>
              {/* Introduction Banner */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50/60 rounded-[2rem] p-6 border border-blue-100 text-xs text-blue-800 leading-relaxed flex items-start gap-4">
                <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-blue-200">
                  <Phone size={24} className="animate-pulse" />
                </div>
                <div className="space-y-1 text-right flex-1 font-sans">
                  <h4 className="font-black text-sm text-blue-950">مستكشف كاشف المتصل والمكالمات المحلي (الطريقة الثانية ➜ ADB / Serial)</h4>
                  <p className="text-slate-600 text-[11px] font-semibold leading-relaxed">
                    لقد اخترت <strong>الطريقة المحلية المباشرة (الخيار الثاني)</strong> لربط الهاتف الذكي للعيادة بشكل كامل مع الكمبيوتر. بموجب هذا التكوين، سيقوم البرنامج في الكمبيوتر برصد المكالمات الواردة للهاتف فوراً، ومطابقة رقم المتصل بقاعدة بيانات مرضى العيادة والتحكم بها من الشاشة!
                  </p>
                </div>
              </div>

              {/* Local Variables Inputs Form */}
              <div className="bg-white border text-right border-slate-150 rounded-[2.5rem] p-6 sm:p-8 space-y-6 shadow-sm">
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                  <span className="flex items-center gap-2 font-black text-xs text-slate-800">
                    <Database size={16} className="text-indigo-600" />
                    <span>إدخال المتغيرات وإعدادات التفعيل للربط المحلي</span>
                  </span>
                  <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full uppercase tracking-wider">
                    LOCAL APP VARIABLES
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 font-sans">
                  {/* Connection Method Choice */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-slate-700 block">طريقة التوصيل المتبعة بالعيادة:</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => saveLocalCallConfig({ ...localCallConfig, connectionMethod: 'adb' })}
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                          localCallConfig.connectionMethod === 'adb'
                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-100 font-black'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Smartphone size={14} />
                        <span>منفذ أندرويد USB (ADB)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => saveLocalCallConfig({ ...localCallConfig, connectionMethod: 'serial' })}
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                          localCallConfig.connectionMethod === 'serial'
                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-100 font-black'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Bluetooth size={14} />
                        <span>منفذ سيريال (COM Serial)</span>
                      </button>
                    </div>
                  </div>

                  {/* Local Web Port */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black text-slate-700 block">منفذ الاستماع ببرنامج Streamlit المحلي:</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={localCallConfig.localPort}
                        onChange={(e) => saveLocalCallConfig({ ...localCallConfig, localPort: e.target.value })}
                        className="w-full pl-3 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 text-left focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                        placeholder="5000"
                      />
                      <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
                        <HardDrive size={14} />
                      </div>
                    </div>
                  </div>

                  {/* Local DB Path */}
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-[11px] font-black text-slate-700 block">مسار ملف قاعدة بيانات العيادة (SQLite / Patients DB Path):</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={localCallConfig.sqlitePath}
                        onChange={(e) => saveLocalCallConfig({ ...localCallConfig, sqlitePath: e.target.value })}
                        className="w-full pl-3 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 text-left focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                        placeholder="C:\SanedDZ\patients.db"
                      />
                      <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
                        <FolderOpen size={14} />
                      </div>
                    </div>
                  </div>

                  {/* ADB specific inputs */}
                  {localCallConfig.connectionMethod === 'adb' && (
                    <>
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-black text-slate-700 block">مسار تثبيت ملف ADB.exe بالكمبيوتر:</label>
                        <div className="relative">
                          <input
                            type="text"
                            value={localCallConfig.adbPath}
                            onChange={(e) => saveLocalCallConfig({ ...localCallConfig, adbPath: e.target.value })}
                            className="w-full pl-3 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 text-left focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                            placeholder="C:\platform-tools\adb.exe"
                          />
                          <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
                            <Smartphone size={14} />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-black text-slate-700 block">معرّف هاتف الطبيب المستهدف (Device ID / Auto):</label>
                        <div className="relative">
                          <input
                            type="text"
                            value={localCallConfig.deviceId}
                            onChange={(e) => saveLocalCallConfig({ ...localCallConfig, deviceId: e.target.value })}
                            className="w-full pl-3 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 text-left focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                            placeholder="auto"
                          />
                          <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
                            <HardDrive size={14} />
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Serial specific inputs */}
                  {localCallConfig.connectionMethod === 'serial' && (
                    <div className="space-y-1.5 md:col-span-2">
                      <label className="text-[11px] font-black text-slate-700 block">منفذ السيريال المتصل به الهاتف أو المودم (Serial COM Port):</label>
                      <div className="relative">
                        <input
                          type="text"
                          value={localCallConfig.comPort}
                          onChange={(e) => saveLocalCallConfig({ ...localCallConfig, comPort: e.target.value })}
                          className="w-full pl-3 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 text-left focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                          placeholder="COM3"
                        />
                        <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
                          <Bluetooth size={14} />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Automated SMS Reminders Section */}
                  <div className="md:col-span-2 border-t border-slate-100 pt-5 mt-2 space-y-4 text-right">
                    <h5 className="text-xs font-black text-slate-800 flex items-center gap-2">
                      <span className="p-1 px-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-xs">✉</span>
                      <span>مجدول ومكثف رسائل التذكير التلقائية لمرضى العيادة (SMS Reminder Scheduler)</span>
                    </h5>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Reminder Send Time */}
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-black text-slate-755 block">توقيت الإرسال اليومي التلقائي (Reminder Dispatch Time):</label>
                        <div className="relative">
                          <input
                            type="time"
                            value={localCallConfig.smsTime}
                            onChange={(e) => saveLocalCallConfig({ ...localCallConfig, smsTime: e.target.value })}
                            className="w-full pl-3 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-center font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                          />
                        </div>
                        <span className="text-[10px] font-bold text-slate-400 block mt-1">يتحقق البرنامج تلقائياً عند حلول هذا الوقت من وجود مواعيد لليوم الموالي (غداً) لإرسال التنبيهات.</span>
                      </div>

                      {/* SMS Enabled checkbox-like button */}
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-black text-slate-755 block">تفويض الإرسال الأوتوماتيكي المبرمج:</label>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = { ...localCallConfig, smsEnabled: !localCallConfig.smsEnabled };
                            saveLocalCallConfig(updated);
                            onShowToast({
                              show: true,
                              message: updated.smsEnabled 
                                ? "تم تفعيل دورة التذكير الآلية لمرضى الغد بنجاح!" 
                                : "تم إيقاف المراسلات التلقائية للغد.",
                              type: 'success'
                            });
                          }}
                          className={`w-full py-2.5 px-4 rounded-xl text-[11px] font-black transition-all border flex items-center justify-between gap-1.5 cursor-pointer ${
                            localCallConfig.smsEnabled
                              ? 'bg-emerald-50 border-emerald-250 text-emerald-800'
                              : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className={`w-2.5 h-2.5 rounded-full ${localCallConfig.smsEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></span>
                            <span>{localCallConfig.smsEnabled ? 'مجدول التذكير نشط ومفعل بالعيادة' : 'تفعيل الإرسال التلقائي للرسائل SMS'}</span>
                          </span>
                          <span className="text-[10px] uppercase font-bold text-slate-400">تبديل الحالة</span>
                        </button>
                      </div>

                      {/* SMS Template Textarea */}
                      <div className="md:col-span-2 space-y-1.5">
                        <label className="text-[11px] font-black text-slate-755 block">صيغة وقالب نص رسالة التذكير غداً (SMS Message Template):</label>
                        <textarea
                          rows={3}
                          value={localCallConfig.smsTemplate}
                          onChange={(e) => saveLocalCallConfig({ ...localCallConfig, smsTemplate: e.target.value })}
                          className="w-full p-3 bg-slate-50 border border-slate-205 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all outline-none leading-relaxed text-right"
                          placeholder="مرحباً {patient_name}، نذكرك بموعدك غداً في عيادة الأسنان على الساعة {appointment_time}."
                        />
                        <div className="flex flex-wrap gap-2 pt-1">
                          <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">المتغيرات الديناميكية:</span>
                          <code className="text-[9.5px] font-mono text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">{"{patient_name}"}</code>
                          <code className="text-[9.5px] font-mono text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">{"{appointment_time}"}</code>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* State Activation Switch */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-150 flex items-center justify-between">
                  <div className="text-right font-sans">
                    <span className="text-xs font-black text-slate-800 block">تنشيط والتعرف التلقائي على المريض المتصل (Caller ID) :</span>
                    <span className="text-[10px] font-bold text-slate-500">
                      عند استقبال مكالمة هاتفية، سيتم تحديث شاشة البرنامج وتنبيه الطبيب فوراً لمعلومات الملف الطبي للمتصل.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = { ...localCallConfig, isActive: !localCallConfig.isActive };
                      saveLocalCallConfig(updated);
                      onShowToast({
                        show: true,
                        message: updated.isActive 
                          ? "تم تفعيل وكاشف الأرقام المحلي ومطابقة المرضى بنجاح!" 
                          : "تم إيقاف كاشف المكالمات المحلي مؤقتاً.",
                        type: 'success'
                      });
                    }}
                    className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-all ${
                      localCallConfig.isActive ? 'bg-emerald-500' : 'bg-slate-350'
                    }`}
                  >
                    <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-all ${
                      localCallConfig.isActive ? '-translate-x-6' : 'translate-x-0'
                    }`}></div>
                  </button>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      saveLocalCallConfig(localCallConfig);
                      onShowToast({
                        show: true,
                        message: "تم حفظ متغيرات الربط الهاتفي لـ Saned DZ محلياً بنجاح !",
                        type: 'success'
                      });
                    }}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-sans text-xs font-black uppercase tracking-wider rounded-xl shadow-lg shadow-indigo-100 flex items-center gap-2 cursor-pointer transition-all"
                  >
                    <Save size={13} />
                    <span>حفظ وثبيت المتغيرات</span>
                  </button>
                </div>
              </div>

              {/* User Manual & Activation Steps - "دليل التفعيل والاستعمال لعيادة الدكتور بن شرقي" */}
              <div className="bg-slate-50 border border-slate-150 rounded-[2.5rem] p-6 sm:p-8 space-y-5">
                <h4 className="text-sm font-black text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2.5">
                  <span className="text-xl">📋</span>
                  <span>دليل التفعيل والاستعمال للعيادة (خطوة بخطوة)</span>
                </h4>

                <div className="space-y-4 text-xs text-slate-650 leading-relaxed font-sans text-right">
                  <div className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10.5px] font-black shrink-0">١</span>
                    <div className="space-y-1">
                      <strong className="text-slate-900 block">إعداد الهاتف وتفعيل تصحيح أخطاء الـ USB (USB Debugging):</strong>
                      <p className="text-[11px] text-slate-600">
                        اذهب في هاتف الأندرويد لـ <strong>الإعدادات ➜ حول الهاتف ➜ اضغط على رقم الإصدار (Build Number) 7 مرات متتالية</strong> حتى يتم تفعيل خيارات المطورين. عندها اذهب لقائمة "خيارات المطورين" وفعّل خيار <strong>تصحيح أخطاء USB (USB Debugging)</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10.5px] font-black shrink-0">٢</span>
                    <div className="space-y-1">
                      <strong className="text-slate-900 block">توصيل الهاتف وتأكيد الثقة بالكمبيوتر:</strong>
                      <p className="text-[11px] text-slate-600">
                        وصّل هاتف الأندرويد بالكمبيوتر باستخدام كابل USB جيد. ستظهر لك رسالة منبثقة على شاشة هاتفك تسألك: <strong>"السماح بتصحيح أخطاء USB لهذا الكمبيوتر؟"</strong> ➜ انقر على <strong>موافق</strong> وقم بالتعليم على خيار "السماح دائماً من هذا الكمبيوتر".
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10.5px] font-black shrink-0">٣</span>
                    <div className="space-y-1">
                      <strong className="text-slate-900 block">تحميل أدوات نظام ADB (Android Debug Bridge):</strong>
                      <p className="text-[11px] text-slate-600">
                        قم بتحميل مجلد الأدوات الرائع والمجاني <strong>Platform Tools</strong> الخاص بنظام ويندوز من موقع قوقل الرسمي، وفك الضغط عنه مثلاً في المسار: <code className="font-mono text-indigo-700 bg-slate-100 px-1 py-0.5 rounded text-[10px]">C:\platform-tools</code>. تأكد من مطابقة المسار في خانة المتغيرات السابقة بدقة!
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10.5px] font-black shrink-0">٤</span>
                    <div className="space-y-1">
                      <strong className="text-slate-900 block">تثبيت بايثون وتشغيل مستمع رنين المتصل بالخلفية:</strong>
                      <p className="text-[11px] text-slate-600">
                        قم بنسخ كود بايثون البرمجي المولد ديناميكياً في الأسفل، واحفظه في ملف باسم <code className="font-mono text-purple-600 bg-slate-100 px-1 rounded text-[10px]">phone_listener.py</code>. قم بفتح نافذة الأوامر Terminal بالكمبيوتر ونفّذ الأمر التالي لتثبيت مكتبات الاتصال والاستماع للأرقام:
                      </p>
                      <div className="bg-slate-950 text-emerald-400 p-2 text-left font-mono rounded-lg mt-1 text-[10px] select-all uppercase" style={{ direction: 'ltr' }}>
                        pip install pyserial requests
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dynamic Daemon script code with real-time variables */}
              <div className="bg-slate-950 text-slate-100 rounded-[2.5rem] p-6 sm:p-8 space-y-6 relative border border-slate-800 shadow-xl" style={{ direction: 'rtl' }}>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                  <div className="text-right font-sans">
                    <h4 className="text-sm font-black text-white flex items-center gap-2 font-mono">
                      <span>⚙️</span>
                      <span>كود مستمع الهاتف المحلي الذكي التلقائي (phone_listener.py)</span>
                    </h4>
                    <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest font-mono">DYNAMIC GENERATED LOCAL DAEMON CODE</p>
                  </div>
                  <button
                    onClick={handleCopyDaemonCode}
                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border shrink-0 flex items-center gap-1.5 ${
                      isDaemonCodeCopied 
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' 
                        : 'bg-white/10 hover:bg-white/20 border-white/20 text-white active:scale-95'
                    }`}
                    style={{ direction: 'ltr' }}
                  >
                    {isDaemonCodeCopied ? (
                      <>
                        <Check size={12} className="text-emerald-400" />
                        <span>CODE COPIÉ !</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span>COPIER LE CODE</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-slate-400 block font-sans text-right">
                      💡 <strong>ملاحظة هامة (الدكتور بن شرقي):</strong> هذا الكود يتفاعل حياً ويتغير سياقه عند تعديلك للمسارات والمتغيرات في الخانات بالأعلى! يمكنك تشغيله في الكمبيوتر بالـ CMD عبر الأمر: <code className="font-mono text-rose-400 bg-slate-905 px-1 rounded text-[10px]">python phone_listener.py</code>.
                    </span>
                  </div>

                  <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
                    <pre className="p-4 overflow-x-auto text-[10px] font-mono text-slate-100 leading-relaxed text-left max-h-[350px] custom-scrollbar" style={{ direction: 'ltr', whiteSpace: 'pre' }}>
                      {localCallDaemonPythonCode}
                    </pre>
                  </div>
                </div>
              </div>

              {/* Streamlit view receiver side script code hint for Doctor */}
              <div className="bg-slate-50 border border-slate-150 rounded-[2.5rem] p-6 sm:p-8 space-y-4">
                <h4 className="text-xs font-black text-indigo-950 flex items-center gap-2">
                  <span>⚓</span>
                  <span>كود استلام الإشارة والحدث (Trigger Event) في واجهة Streamlit الرئيسية للكمبيوتر:</span>
                </h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  لكي يتلقى مخدم Streamlit إشارة الرنين من المستمع الخلفي <code className="font-mono text-emerald-800 bg-slate-150 rounded px-1 text-[10px]">phone_listener.py</code> ويقوم بتحديث الواجهة لعرض معلومات الملف الطبي فوراً؛ أضف هذا الجزء البرمجي الصغير داخل الملف الرئيسي لبرنامجك <code className="font-mono text-emerald-800 bg-slate-150 rounded px-1 text-[10px]">app.py</code>:
                </p>

                <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <pre className="p-4 overflow-x-auto text-[10px] font-mono text-slate-800 leading-relaxed text-left max-h-[220px] custom-scrollbar" style={{ direction: 'ltr', whiteSpace: 'pre' }}>
{`import streamlit as st
import json

# دالة مخصصة لإنشاء مخدم استماع داخلي مع Streamlit
# لاستقبال طلبات الـ POST من مستكشف الأرقام الذكي phone_listener.py
# (يمكنك حفظها بملف api.py لتشغيل منفصل)

# في ملف app.py للعيادة:
if "incoming_call" not in st.session_state:
    st.session_state.incoming_call = None

# التحقق من وجود مكالمة جديدة لعرض التنبيه فوراً
if st.session_state.incoming_call:
    call_data = st.session_state.incoming_call
    st.toast(f"🔔 مكالمة هاتفية واردة من: {call_data['patient_name']}", icon="📞")
    
    # نافذة تظهر فوراً لفتح ملف المريض الطبي ومراجعة ملفه
    with st.expander(f"⚠️ مكالمة واردة: {call_data['patient_name']} ({call_data['incoming_number']})", expanded=True):
        st.write(f"👤 **اسم المريض المسجل:** {call_data['patient_name']}")
        st.write(f"🩹 **رابط سريع لبطاقته الطبية:** {call_data['patient_id']}")
        col_act1, col_act2 = st.columns(2)
        with col_act1:
            if st.button("📂 فتح الملف الطبي للمريض فوراً", key="open_incoming"):
                # الكود البرمجي لفتح ملف المريض
                st.session_state.selected_patient_id = call_data['patient_id']
                st.session_state.incoming_call = None # تصفير المكالمة بعد الاستلام
                st.rerun()
        with col_act2:
            if st.button("❌ تجاهل التنبيه"):
                st.session_state.incoming_call = None
                st.rerun()`}
                  </pre>
                </div>
              </div>

              {/* Standalone Testing SMS Manual section */}
              <div className="bg-amber-50/50 border border-amber-150 rounded-[2.5rem] p-6 sm:p-8 space-y-4">
                <h4 className="text-xs font-black text-amber-950 flex items-center gap-2">
                  <span>🧪</span>
                  <span>اختبار إرسال SMS برقم حقيقي تجريبي (مستحسن قبل الدمج في "Saned DZ"):</span>
                </h4>
                <div className="text-[11px] text-amber-900 leading-relaxed space-y-2">
                  <p>
                    نرجو من الدكتور بن شرقي دائماً اختبار دقة واستجابة المودم أو الهاتف لأوامر SMS بشكل منفرد أولاً!
                    احفظ هذا الكود المستقل البسيط باسم <code className="font-mono bg-amber-100 px-1 py-0.5 rounded text-red-700">test_sms_com.py</code>، واكتب فيه رقم هاتفك الحقيقي، ثم قم بتشغيله بالكمبيوتر بالـ CMD بهدف تأكيد نجاح الإرسال:
                  </p>
                </div>

                <div className="relative overflow-hidden rounded-xl border border-amber-200 bg-white">
                  <pre className="p-4 overflow-x-auto text-[10px] font-mono text-slate-800 leading-relaxed text-left max-h-[250px] custom-scrollbar" style={{ direction: 'ltr', whiteSpace: 'pre' }}>
{`# test_sms_com.py
import serial
import time

# اكتب إعدادات عيادتك الحقيقية هنا للتجريب
PORT = "${localCallConfig.comPort}" 
PHONE_NUMBER = "+213555123456" # استبدله برقمك الشخصي لتلقي رسالة الاختبار
MESSAGE = "تجربة إشعار SMS تلقائي من نظام عيادة الأسنان الذكي Saned DZ !"

def test_device_sms():
    print(f"🔌 جاري فتح منفذ السيريال المتصل بالهاتف: {PORT} بسرعة 9600...")
    try:
        ser = serial.Serial(PORT, 9605 if hasattr(serial, 'Serial') else 9600, timeout=3)
        time.sleep(1)
        
        # 1. التأكد من استجابة الجهاز للأوامر
        ser.write(b"AT\\r\\n")
        time.sleep(1)
        print("رد الجهاز على AT:", ser.read(ser.in_waiting).decode('utf-8', errors='ignore'))
        
        # 2. تفعيل الوضع النصي للرسائل
        ser.write(b"AT+CMGF=1\\r\\n")
        time.sleep(1)
        print("رد الجهاز على وضع النص CMGF:", ser.read(ser.in_waiting).decode('utf-8', errors='ignore'))
        
        # 3. إعداد الرقم المستهدف
        command = f'AT+CMGS="{PHONE_NUMBER}"\\r\\n'
        ser.write(command.encode('utf-8'))
        time.sleep(1)
        
        # 4. كتابة محتوى الرسالة وتأكيد الإرسال بالرمز Ctrl+Z (أو \\x1a)
        print(f"📡 جاري إرسال الرسالة إلى {PHONE_NUMBER} ...")
        ser.write(MESSAGE.encode('utf-8') + b"\\x1a")
        
        # انتظار كافي لإنهاء الإرسال بالشبكة
        time.sleep(4)
        response = ser.read(ser.in_waiting).decode('utf-8', errors='ignore')
        print("الرد النهائي للمودم بعد الإرسال:\\n", response)
        
        if "OK" in response or "+CMGS" in response:
            print("🎉 نجاح الإرسال! لقد استجاب الهاتف الموصول بنجاح تام وسوف تتلقى الرسالة!")
        else:
            print("⚠️ لم تظهر علامة النجاح OK، يرجى تفقد التغطية أو رصيد الشريحة وتفاصيل المودم.")
            
        ser.close()
    except Exception as e:
        print(f"❌ خطأ فادح بالاتصال بالمنفذ: {e}")

if __name__ == "__main__":
    test_device_sms()`}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'google_login' && (
            <div className="space-y-6">
              {/* Introduction banner */}
              <div className="bg-sky-50/60 rounded-[2rem] p-6 border border-sky-100 text-xs text-sky-800 leading-relaxed flex items-start gap-4">
                <div className="w-10 h-10 bg-sky-500 text-white rounded-xl flex items-center justify-center shrink-0">
                  <Cloud size={20} />
                </div>
                <div className="space-y-1.5 flex-1">
                  <h4 className="font-extrabold text-sm text-sky-950">Intégration Google OAuth 2.0</h4>
                  <p className="text-slate-600 text-[11px] font-semibold leading-relaxed font-sans">
                    Cette fonctionnalité permet aux médecins de se connecter de manière hautement sécurisée via Google OAuth 2.0. Elle offre un accès décentralisé tout en garantissant que les données médicales restent confidentielles et ne soient jamais sauvegardées sur des serveurs externes.
                  </p>
                </div>
              </div>

              {/* Security Policy Description in French */}
              <div className="bg-slate-50 border border-slate-100 rounded-[2rem] p-6 space-y-3">
                <h5 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Shield size={14} className="text-sky-600" />
                  <span>Cadre d'utilisation & Sécurité des données</span>
                </h5>
                <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                  Nous utilisons la technologie Google OAuth 2.0 pour permettre à nos utilisateurs (médecins) de se connecter en toute sécurité avec leurs comptes Google dans notre logiciel de bureau, garantissant la sécurité des données et une expérience utilisateur personnalisée. L'application ne stocke ni ne partage d'informations sensibles sur les utilisateurs ; elle fonctionne uniquement comme une interface pour interagir avec les données de la clinique du médecin.
                </p>
              </div>

              {/* Login Status and Control */}
              <div className="bg-white border border-slate-150 rounded-[2.5rem] p-6 sm:p-8 space-y-6 shadow-sm font-sans">
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                  <span className="flex items-center gap-2 font-black text-xs text-slate-800">
                    <LogIn size={16} className="text-sky-600" />
                    <span>Statut de la Connexion Google</span>
                  </span>
                  {doctorSession ? (
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full uppercase tracking-wider">
                      Connecté
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full uppercase tracking-wider">
                      Non Connecté
                    </span>
                  )}
                </div>

                {doctorSession ? (
                  /* Connected State UI */
                  <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-slate-50 border border-slate-100 rounded-2xl">
                    {doctorSession.picture ? (
                      <img src={doctorSession.picture} referrerPolicy="no-referrer" alt={doctorSession.name} className="w-14 h-14 rounded-full border-2 border-sky-205 shadow-sm" />
                    ) : (
                      <div className="w-14 h-14 bg-sky-500 text-white rounded-full flex items-center justify-center font-black text-lg">
                        {doctorSession.name?.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1 text-center sm:text-left space-y-1">
                      <h4 className="font-extrabold text-sm text-slate-850">{doctorSession.name}</h4>
                      <p className="text-xs text-slate-500 font-mono">{doctorSession.email}</p>
                      <p className="text-[10px] text-slate-400">
                        Session active de connexion
                      </p>
                    </div>
                    <button
                      onClick={handleDisconnectGoogleDoctor}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer shadow-md shadow-rose-150 active:scale-95 transition-all text-center"
                    >
                      <LogOut size={12} />
                      <span>Se Déconnecter</span>
                    </button>
                  </div>
                ) : (
                  /* Disconnected State UI */
                  <div className="space-y-4">
                    <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                      Connectez-vous avec votre compte Google professionnel pour gérer les synchronisations et accès sécurisés.
                    </p>

                    {window.self !== window.top && (
                      <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200 text-[11px] text-amber-800 leading-relaxed flex flex-col gap-1">
                        <span className="font-black text-amber-900">⚠️ Attention Mode Aperçu (iFrame)</span>
                        <p>
                          L'authentification Google OAuth nécessite d'ouvrir l'application dans un nouvel onglet pour que la fenêtre d'authentification s'ouvre correctement.
                        </p>
                      </div>
                    )}

                    <div className="flex flex-col gap-4">
                      {/* Client ID input */}
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-700 px-1">
                          Client ID Google OAuth
                        </label>
                        <input
                          type="text"
                          value={localConfig.clientId}
                          onChange={(e) => saveConfig({ ...localConfig, clientId: e.target.value })}
                          placeholder="xxxxxxxx.apps.googleusercontent.com"
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 hover:border-slate-300 focus:border-sky-500 focus:bg-white text-slate-700 rounded-2xl font-bold text-xs outline-none transition-all placeholder:text-slate-300"
                        />
                      </div>

                      <div className="flex justify-center pt-2">
                        <button
                          onClick={handleConnectGoogleDoctor}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-black uppercase tracking-widest cursor-pointer shadow-md shadow-sky-100 active:scale-95 transition-all"
                        >
                          <LogIn size={14} />
                          <span>Se connecter avec Google (OAuth 2.0)</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

      {/* Footer */}
      {!isInline && (
        <div className="p-5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-lg shadow-blue-100 hover:shadow-xl transition-all active:scale-95"
          >
            Fermer
          </button>
        </div>
      )}
    </div>
  );

  if (isInline) {
    return innerContent;
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div 
          className="fixed inset-0 z-[600] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 30 }}
            className="w-full max-w-2xl flex flex-col items-center"
          >
            {innerContent}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default GoogleSettingsModal;
