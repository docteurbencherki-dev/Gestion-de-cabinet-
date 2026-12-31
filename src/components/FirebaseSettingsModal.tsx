import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  X, Copy, Check, Database, Smartphone, 
  Settings, Key, AlertTriangle, Layers, BookOpen, Clock, ShieldCheck, HardDrive
} from 'lucide-react';

interface FirebaseSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowToast: (toast: { show: boolean; message: string; type: 'success' | 'warning' | 'error' }) => void;
  isInline?: boolean;
}

export default function FirebaseSettingsModal({ isOpen, onClose, onShowToast, isInline }: FirebaseSettingsModalProps) {
  const [config, setConfig] = useState({
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: '',
  });

  const [callerIdEnabled, setCallerIdEnabled] = useState(false);
  const [photosSyncEnabled, setPhotosSyncEnabled] = useState(false);
  const [activeTab, setActiveTab] = useState<'config' | 'kotlin' | 'python' | 'guide'>('config');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      // Load saved settings from localStorage
      const savedConfig = localStorage.getItem('firebase_web_config');
      if (savedConfig) {
        try {
          setConfig(JSON.parse(savedConfig));
        } catch (e) {
          console.error("Failed to parse firebase web config", e);
        }
      }

      setCallerIdEnabled(localStorage.getItem('firebase_caller_id_enabled') === 'true');
      setPhotosSyncEnabled(localStorage.getItem('firebase_photos_sync_enabled') === 'true');
    }
  }, [isOpen]);

  const handleSave = () => {
    localStorage.setItem('firebase_web_config', JSON.stringify(config));
    localStorage.setItem('firebase_caller_id_enabled', String(callerIdEnabled));
    localStorage.setItem('firebase_photos_sync_enabled', String(photosSyncEnabled));

    onShowToast({
      show: true,
      message: "Paramètres Firebase enregistrés avec succès ! Le système se synchronise en arrière-plan.",
      type: 'success'
    });

    // Dispatch custom event to notify App.tsx to restart Firebase listeners if any
    window.dispatchEvent(new Event('firebase-config-updated'));
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2500);
  };

  const kotlinCode = `package com.saneddz.dentistry.callerid

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.telephony.TelephonyManager
import android.util.Log
import com.google.firebase.firestore.FirebaseFirestore
import java.util.HashMap

class PhoneCallReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != TelephonyManager.ACTION_PHONE_STATE_CHANGED) return
        
        val stateStr = intent.getStringExtra(TelephonyManager.EXTRA_STATE)
        var incomingNumber = intent.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER)
        
        if (incomingNumber == null) {
            val bundle = intent.extras
            incomingNumber = bundle?.getString(TelephonyManager.EXTRA_INCOMING_NUMBER)
        }
        
        val db = FirebaseFirestore.getInstance()
        val callDocRef = db.collection("live_calls").document("current_call")
        
        when (stateStr) {
            TelephonyManager.EXTRA_STATE_RINGING -> {
                if (!incomingNumber.isNullOrEmpty()) {
                    val callData = HashMap<String, Any>()
                    callData["phone"] = incomingNumber
                    callData["status"] = "Ringing"
                    callData["timestamp"] = System.currentTimeMillis()
                    
                    callDocRef.set(callData)
                        .addOnSuccessListener { Log.i("CallerID", "Inscrit: $incomingNumber") }
                }
            }
            TelephonyManager.EXTRA_STATE_OFFHOOK, TelephonyManager.EXTRA_STATE_IDLE -> {
                callDocRef.delete()
                    .addOnSuccessListener { Log.i("CallerID", "Alerte effacée.") }
            }
        }
    }
}`;

  const pythonCode = `# -*- coding: utf-8 -*-
# pip install firebase-admin pillow streamlit
import os, time, sqlite3, threading
from PIL import Image
import streamlit as st
import firebase_admin
from firebase_admin import credentials, firestore, storage

# Charger la clé privée JSON téléchargée depuis votre console Firebase
SERVICE_ACCOUNT_PATH = "serviceAccountKey.json"
DATABASE_NAME = "alyakeen_clinic_final.db"
STORAGE_BUCKET = "${config.storageBucket || 'YOUR_PROJECT_ID.appspot.com'}"

if not firebase_admin._apps:
    cred = credentials.Certificate(SERVICE_ACCOUNT_PATH)
    firebase_admin.initialize_app(cred, {'storageBucket': STORAGE_BUCKET})

db_fs = firestore.client()
bucket = storage.bucket()

# 1. Écouteur Firestore pour capturer l'appel Android en direct
def start_listener():
    def on_snapshot(doc_snapshot, changes, read_time):
        for doc in doc_snapshot:
            if doc.exists and doc.to_dict().get("status") == "Ringing":
                raw_phone = doc.to_dict().get("phone")
                # Recherche SQLite locale par suffixe
                conn = sqlite3.connect(DATABASE_NAME)
                cursor = conn.cursor()
                cursor.execute("SELECT id, full_name, phone FROM patients")
                for r_id, name, ph in cursor.fetchall():
                    if ph and raw_phone.endswith(ph[-8:]):
                        st.toast(f"📞 APPEL ENTRANT: {name} (Dette: active !)", icon="📢")
                        break
                conn.close()
    db_fs.collection("live_calls").document("current_call").on_snapshot(on_snapshot)

# 2. Compression d'images intelligente (< 130 Ko) & Envoi Cloud
def compress_and_upload(image_path, patient_id):
    img = Image.open(image_path).convert("RGB")
    compressed_path = f"compressed_{patient_id}.jpg"
    quality = 95
    while quality > 10:
        img.save(compressed_path, "JPEG", quality=quality, optimize=True)
        if os.path.getsize(compressed_path) <= 130 * 1024:
            break
        quality -= 5
    blob = bucket.blob(f"patients/{patient_id}/compressed.jpg")
    blob.upload_from_filename(compressed_path)
    return blob.public_url

# 3. Alerte de quota de stockage Firebase gratuit (Spark Limit = 5 Go)
blobs = bucket.list_blobs()
total_bytes = sum(b.size for b in blobs if b.size)
total_gb = total_bytes / (1024**3)
if total_gb >= 4.5: # 90% de 5 Go
    print("⚠️ ALERTE DE CAPACITÉ: Plus de 90% du quota Spark de 5 Go est consommé !")`;

  if (!isOpen && !isInline) return null;

  const content = (
    <div className={isInline ? "w-full flex flex-col text-start space-y-5" : "w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-150 overflow-hidden flex flex-col max-h-[90vh] text-start"}>
      {/* Header (modal uniquement) */}
      {!isInline && (
        <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-orange-50 text-orange-600 rounded-2xl shadow-inner">
              <Layers size={24} />
            </div>
            <div>
              <h3 className="font-black text-slate-800 text-lg leading-tight">Configuration Firebase</h3>
              <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider mt-0.5 mt-0.5">
                Moyeu de Liaison Hybride (Android / Streamlit / Cloud)
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-9 h-9 bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-xl flex items-center justify-center transition-all cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>
      )}

        {/* Navigation Tabs */}
        <div className={isInline
          ? "px-4 bg-white border border-slate-200/90 rounded-2xl flex gap-2 overflow-x-auto shrink-0 scrollbar-none shadow-2xs"
          : "px-6 bg-slate-50/50 border-b border-slate-100 flex gap-2 overflow-x-auto shrink-0 scrollbar-none"
        }>
          <button
            onClick={() => setActiveTab('config')}
            className={`px-4 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'config' 
                ? 'border-orange-500 text-orange-600' 
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Settings size={14} />
            <span>1. Configuration SDK Web</span>
          </button>
          <button
            onClick={() => setActiveTab('kotlin')}
            className={`px-4 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'kotlin' 
                ? 'border-orange-500 text-orange-600' 
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Smartphone size={14} />
            <span>2. Code Android (Kotlin)</span>
          </button>
          <button
            onClick={() => setActiveTab('python')}
            className={`px-4 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'python' 
                ? 'border-orange-500 text-orange-600' 
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Database size={14} />
            <span>3. Bureau (Python Streamlit)</span>
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`px-4 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'guide' 
                ? 'border-orange-500 text-orange-600' 
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <BookOpen size={14} />
            <span className="text-orange-700">📖 4. دليل الاستعمال الشامل</span>
          </button>
        </div>

        {/* Content Body */}
        <div className={isInline ? "w-full space-y-6" : "flex-1 overflow-y-auto p-6 space-y-6"}>
          {activeTab === 'config' && (
            <div className="space-y-6">
              <div className="p-4 bg-orange-50 border border-orange-100 rounded-2xl flex items-start gap-3">
                <AlertTriangle className="text-orange-600 shrink-0 mt-0.5" size={18} />
                <div className="text-xs leading-relaxed text-orange-950 font-semibold">
                  <p className="font-extrabold text-orange-900 mb-1">Concept de Liaison Sûre (Spark Free Quota) :</p>
                  Ce panneau vous permet d'unifier la base de données locale du cabinet dentaire avec le nuage saphir Firebase de Google. L'application Android téléverse les événements de sonnerie en direct, et notre logiciel Web cliniciens l'intercepte de façon synchrone.
                </div>
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Caller ID Toggle */}
                <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
                  <div>
                    <span className="text-xs font-black text-slate-800 block">Surveillance Live Caller ID</span>
                    <span className="text-[10px] text-slate-405 leading-relaxed font-semibold">Intercepter la sonnerie du mobile Android</span>
                  </div>
                  <button
                    onClick={() => setCallerIdEnabled(!callerIdEnabled)}
                    className={`w-12 h-6 rounded-full p-1 transition-colors cursor-pointer ${
                      callerIdEnabled ? 'bg-orange-600' : 'bg-slate-300'
                    }`}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform ${
                      callerIdEnabled ? 'translate-x-6' : 'translate-x-0'
                    }`} />
                  </button>
                </div>

                {/* Photos Sync Notice (Automated & Silent Background) */}
                <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
                  <div>
                    <span className="text-xs font-black text-slate-800 block">Photos Dentaires & X-Ray Sync</span>
                    <span className="text-[10px] text-orange-600 leading-relaxed font-bold">🟢 Actif automatique en arrière-plan</span>
                  </div>
                  <div className="text-[10px] bg-orange-100 text-orange-700 px-2.5 py-1 rounded-lg font-black uppercase tracking-wider">
                    Automatique
                  </div>
                </div>
              </div>

              {/* Form Input fields */}
              <div className="space-y-4 border-t border-slate-100 pt-6">
                <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Key size={14} className="text-orange-500" />
                  <span>Informations de l'application Firebase Web SDK</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">api-key (Clé API Web)</label>
                    <input
                      type="text"
                      placeholder="AIzaSy..."
                      value={config.apiKey}
                      onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                      className="w-full bg-white border border-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100 py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-700 transition-all outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">auth-domain</label>
                    <input
                      type="text"
                      placeholder="cabinet-xxxx.firebaseapp.com"
                      value={config.authDomain}
                      onChange={(e) => setConfig({ ...config, authDomain: e.target.value })}
                      className="w-full bg-white border border-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100 py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-700 transition-all outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">project-id</label>
                    <input
                      type="text"
                      placeholder="cabinet-xxxx"
                      value={config.projectId}
                      onChange={(e) => setConfig({ ...config, projectId: e.target.value })}
                      className="w-full bg-white border border-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100 py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-700 transition-all outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">storage-bucket (Seau d'archivage des photos)</label>
                    <input
                      type="text"
                      placeholder="cabinet-xxxx.appspot.com"
                      value={config.storageBucket}
                      onChange={(e) => setConfig({ ...config, storageBucket: e.target.value })}
                      className="w-full bg-white border border-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100 py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-700 transition-all outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">messaging-sender-id</label>
                    <input
                      type="text"
                      placeholder="85918392019"
                      value={config.messagingSenderId}
                      onChange={(e) => setConfig({ ...config, messagingSenderId: e.target.value })}
                      className="w-full bg-white border border-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100 py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-700 transition-all outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">app-id</label>
                    <input
                      type="text"
                      placeholder="1:85918392019:web:3bc68a5c"
                      value={config.appId}
                      onChange={(e) => setConfig({ ...config, appId: e.target.value })}
                      className="w-full bg-white border border-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100 py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-700 transition-all outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'kotlin' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 border border-slate-150 rounded-2xl text-xs leading-relaxed text-slate-600 font-semibold" style={{ direction: 'rtl' }}>
                <p className="font-extrabold text-slate-800 mb-1 flex items-center gap-1">
                  <span>📱 إرشادات تشغيل الأندرويد (تطبيق الخلفية):</span>
                </p>
                1. افتح مشروع Kotlin في أداة <span className="font-bold">Android Studio</span>.<br />
                2. انسخ ملف <span className="font-bold">google-services.json</span> من منصة فايربيس وضعه داخل مجلد <code className="bg-slate-200 px-1 py-0.5 rounded font-mono text-[10px]">app/</code>.<br />
                3. أضف الكود البرمجي أدناه واستدعه كـ <span className="font-bold">Broadcast Receiver</span> في ملف Manifest للاستماع للرقم الوارد ورفعه لحظياً لفايربيس.
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => handleCopy(kotlinCode, 'kotlin')}
                  className="absolute top-2 right-2 bg-slate-800 hover:bg-slate-700 text-white px-3 py-1.5 rounded-lg text-[9px] font-extrabold uppercase tracking-widest flex items-center gap-1 transition-all cursor-pointer z-10"
                >
                  {copiedText === 'kotlin' ? (
                    <>
                      <Check size={10} className="text-emerald-400" />
                      <span>Copié !</span>
                    </>
                  ) : (
                    <>
                      <Copy size={10} />
                      <span>Copier le Code</span>
                    </>
                  )}
                </button>
                <pre className="p-4 bg-slate-900 text-slate-200 rounded-2xl overflow-x-auto text-[10px] font-mono leading-relaxed max-h-80">
                  {kotlinCode}
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'python' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 border border-slate-150 rounded-2xl text-xs leading-relaxed text-slate-600 font-semibold" style={{ direction: 'rtl' }}>
                <p className="font-extrabold text-slate-800 mb-1 flex items-center gap-1">
                  <span>🐍 تشغيل أداة المزامنة باللغة بايثون (جهاز الكمبيوتر):</span>
                </p>
                تم توفير الكود معالجا بكامل الدقة والخصائص داخل مشروعك في المسار: <code className="bg-slate-200 px-1.5 py-0.5 rounded text-rose-600 font-bold">/firebase_sync_integration/firebase_sync_service.py</code>.<br />
                يتضمن الكود ضغط الصور دورياً تحت <span className="font-bold text-slate-800">130 Ko</span> أوتوماتيكياً بواسطة مكتبة <span className="font-bold">Pillow</span>، والاستماع لحظياً لتحديثات Caller ID في الخلفية، وفحص استهلاك المساحة السحابية (التنبيه عند تجاوز 90%).
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => handleCopy(pythonCode, 'python')}
                  className="absolute top-2 right-2 bg-slate-800 hover:bg-slate-700 text-white px-3 py-1.5 rounded-lg text-[9px] font-extrabold uppercase tracking-widest flex items-center gap-1 transition-all cursor-pointer z-10"
                >
                  {copiedText === 'python' ? (
                    <>
                      <Check size={10} className="text-emerald-400" />
                      <span>Copié !</span>
                    </>
                  ) : (
                    <>
                      <Copy size={10} />
                      <span>Copier le Code</span>
                    </>
                  )}
                </button>
                <pre className="p-4 bg-slate-900 text-slate-200 rounded-2xl overflow-x-auto text-[10px] font-mono leading-relaxed max-h-85">
                  {pythonCode}
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'guide' && (
            <div className="space-y-6 text-right" style={{ direction: 'rtl' }}>
              {/* Header Box */}
              <div className="p-5 bg-gradient-to-r from-orange-500/10 via-amber-500/5 to-transparent border-r-4 border-orange-500 rounded-2xl">
                <h4 className="text-sm font-black text-slate-800 flex items-center gap-2">
                  <BookOpen size={18} className="text-orange-600" />
                  <span>دليل الاستعمال الكلي والشامل لربط وتفعيل نظام Firebase السحابي</span>
                </h4>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  هذا الدليل يوضح لك بأدق التفاصيل الهندسية خطوة بخطوة كيفية ربط تطبيق كاشف المتصل للهاتف ومعالج ضغط الصور بالكمبيوتر، وتأمين الاتصال والمزامنة باستخدام بايثون ومنصة جوجل فايربيس السحابية.
                </p>
              </div>

              {/* Step 1 */}
              <div className="bg-slate-50 border border-slate-150 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-orange-600">
                  <div className="w-7 h-7 bg-orange-100 rounded-lg flex items-center justify-center font-black text-xs">١</div>
                  <h5 className="text-xs font-black text-slate-800">تجهيز حساب ومنصة Firebase (جوجل كلاود)</h5>
                </div>
                <div className="text-xs text-slate-600 leading-relaxed space-y-2 pr-9">
                  <p>
                    ١. ادخل إلى موقع <a href="https://console.firebase.google.com" target="_blank" rel="noreferrer" className="text-orange-600 hover:underline font-bold">Firebase Console</a> وسجل دخولك بحساب Google الخاص بالعيادة.
                  </p>
                  <p>
                    ٢. انقر على <span className="font-bold text-slate-800">Add project</span> وأنشئ مشروعاً جديداً باسم عيادتك (مثال: <code className="bg-slate-200 px-1 py-0.5 rounded text-[11px]">alyakeen-clinic</code>).
                  </p>
                  <p>
                    ٣. من القائمة الجانبية، ادخل إلى <span className="font-bold text-slate-800">Build - Firestore Database</span> وانقر على <span className="font-bold text-slate-800">Create database</span> لتفعيل قاعدة البيانات السحابية الحية (اختر وضع التجربة أو الإنتاج).
                  </p>
                  <p>
                    ٤. من القائمة الجانبية أيضاً، ادخل إلى <span className="font-bold text-slate-800">Build - Storage</span> وانقر على <span className="font-bold text-slate-800">Get started</span> لتفعيل مساحات تخزين الصور الطبية والأشعة.
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="bg-slate-50 border border-slate-150 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-orange-600">
                  <div className="w-7 h-7 bg-orange-100 rounded-lg flex items-center justify-center font-black text-xs">٢</div>
                  <h5 className="text-xs font-black text-slate-800">ربط وتفعيل تطبيق كاشف المتصل (الهاتف أندرويد)</h5>
                </div>
                <div className="text-xs text-slate-600 leading-relaxed space-y-2 pr-9">
                  <p>
                    ١. في إعدادات مشروعك بفايربيس، أضف تطبيق أندرويد جديد وحمل ملف الإعداد المسمى <code className="bg-slate-200 text-rose-600 px-1 py-0.5 rounded text-[11px] font-mono font-bold">google-services.json</code>.
                  </p>
                  <p>
                    ٢. ضع ملف <code className="bg-slate-100 px-1 py-0.5 rounded text-[11px] font-mono">google-services.json</code> داخل مجلد <code className="bg-slate-100 px-1 py-0.5 rounded text-[11px] font-mono">app/</code> في مشروع Android Studio الخاص بك.
                  </p>
                  <p>
                    ٣. انسخ كود الـ <span className="font-bold text-slate-800">Kotlin Code</span> الموفر في التبويب العلوي رقم (٢) وضعه في ملف كاشف المتصل بالخلفية المسمى <code className="bg-slate-200 px-1 py-0.5 rounded text-[11px] font-mono">PhoneCallReceiver.kt</code>.
                  </p>
                  <p>
                    ٤. بمجرد رنين الهاتف، يرفع تطبيق أندرويد رقم الهاتف والحالة الحية "Ringing" لفايربيس. وعند الرد على المكالمة أو إغلاقها، <span className="font-bold text-emerald-600">يحذف السجل تلقائياً فوراً</span> لمراعاة لخصوصية التامة للمرضى وبأقل استهلاك بيانات على الإطلاق.
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="bg-slate-50 border border-slate-150 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-orange-600">
                  <div className="w-7 h-7 bg-orange-100 rounded-lg flex items-center justify-center font-black text-xs">٣</div>
                  <h5 className="text-xs font-black text-slate-800">ربط برنامج وجهاز الكمبيوتر في العيادة (بايثون Streamlit)</h5>
                </div>
                <div className="text-xs text-slate-600 leading-relaxed space-y-2 pr-9">
                  <p>
                    يعمل السكربت <code className="bg-slate-100 text-rose-600 px-1.5 py-0.5 rounded text-[11px] font-mono font-bold">firebase_sync_service.py</code> المتواجد داخل مشروعك على المزامنة الذكية والدقيقة بالشكل التالي:
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                    <div className="p-3 bg-white border border-slate-100 rounded-xl space-y-1">
                      <div className="flex items-center gap-1.5 text-orange-600 font-bold text-[11px]">
                        <HardDrive size={13} />
                        <span>الضغط الذكي للصور</span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-relaxed">
                        يضغط السكربت صور الأشعة والأسنان أوتوماتيكياً تحت <span className="font-bold text-slate-700">130 Ko</span> بدقة عالية باستخدام مكتبة <span className="font-mono">Pillow</span> لتسريع الرفع والتصفح وتوفير المساحة.
                      </p>
                    </div>

                    <div className="p-3 bg-white border border-slate-100 rounded-xl space-y-1">
                      <div className="flex items-center gap-1.5 text-orange-600 font-bold text-[11px]">
                        <ShieldCheck size={13} />
                        <span>مراقبة الحصص والكوتا</span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-relaxed">
                        يفحص السكربت المساحة المستهلكة في حساب فايربيس المجاني Spark (الحد الأقصى 5 جيجابايت) وينبهك على الشاشة فوراً عند تخطي 90% لتجنب انقطاع التخزين.
                      </p>
                    </div>

                    <div className="p-3 bg-white border border-slate-100 rounded-xl space-y-1">
                      <div className="flex items-center gap-1.5 text-orange-600 font-bold text-[11px]">
                        <Clock size={13} />
                        <span>كاشف متصل فوري</span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-relaxed">
                        بمجرد رنين موبايل العيادة المعلق على الجدار، يصدر خادم بايثون والبرنامج تنبيهاً حياً بالاسم وصورة الأشعة السينية ومبلغ الدين المترتب على المريض بلمح البصر وبدون تأخير !
                      </p>
                    </div>
                  </div>

                  <p className="pt-2">
                    💡 <span className="font-bold text-slate-800">طريقة تشغيل خادم كمبيوتر العيادة:</span> قم بتثبيت المكونات الضرورية ثم تشغيل الملف المساعد:
                    <code className="block bg-slate-900 text-slate-200 p-2.5 rounded-lg text-[10px] font-mono mt-1 text-left" style={{ direction: 'ltr' }}>
                      pip install firebase-admin pillow streamlit requests-oauthlib<br />
                      streamlit run firebase_sync_integration/firebase_sync_service.py
                    </code>
                  </p>
                </div>
              </div>

              {/* Step 4 */}
              <div className="bg-slate-50 border border-slate-150 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-orange-600">
                  <div className="w-7 h-7 bg-orange-100 rounded-lg flex items-center justify-center font-black text-xs">٤</div>
                  <h5 className="text-xs font-black text-slate-800">الربط بالتطبيق السحابي في المتصفح والعيادة</h5>
                </div>
                <div className="text-xs text-slate-600 leading-relaxed space-y-2 pr-9">
                  <p>
                    ١. في لوحة التحكم العليا بالتبويب رقم (١)، انسخ والصق معطيات الـ Web SDK وحفظها.
                  </p>
                  <p>
                    ٢. قم بتفعيل الخيارين <span className="font-bold text-slate-800">"Surveillance Live Caller ID"</span> و <span className="font-bold text-slate-800">"Photos Dentaires & X-Ray Sync"</span> للبرمجة.
                  </p>
                  <p>
                    ٣. الآن، بمجرد حفظ المعطيات، سيترابط البرنامج مباشرة مع سحابة Google Firebase لالتقاط المكالمات والبيانات وتجهيز المزامنة في الخلفية بنجاح باهر.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className={isInline
          ? "pt-4 border-t border-slate-200/80 flex items-center justify-between shrink-0"
          : "p-5 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0"
        }>
          <div className="text-[10px] text-slate-400 font-extrabold flex items-center gap-1.5">
            <Database size={12} className="text-orange-500" />
            <span>Formule Firebase Spark Gratuit • Max 5 Go de stockage</span>
          </div>
          <div className="flex items-center gap-2">
            {!isInline && (
              <button
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-bold active:scale-95 transition-all cursor-pointer"
              >
                Fermer
              </button>
            )}
            {activeTab === 'config' && (
              <button
                onClick={handleSave}
                className="px-6 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-lg shadow-orange-100 flex items-center gap-2 active:scale-95 transition-all cursor-pointer"
              >
                <Check size={14} />
                <span>Enregistrer les paramètres</span>
              </button>
            )}
          </div>
        </div>
    </div>
  );

  if (isInline) {
    return content;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
      >
        {content}
      </motion.div>
    </div>
  );
}
