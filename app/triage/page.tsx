'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import api from '@/lib/api'
import { useLanguage } from '@/contexts/LanguageContext'
import LanguageSwitcher from '@/components/LanguageSwitcher'

interface Appointment {
  id:           string
  doctor_name:  string | null
  scheduled_at: string
  status:       string
}

const localeMap: Record<string, string> = {
  fr: 'fr-FR', en: 'en-GB', es: 'es-ES', ar: 'ar-SA',
}

export default function TriagePage() {
  const router = useRouter()
  const { t, locale } = useLanguage()
  const dateLocale = localeMap[locale] || 'fr-FR'
  const [loading, setLoading] = useState(false)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loadingAppointments, setLoadingAppointments] = useState(true)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [form, setForm] = useState({
    appointment_id:  '',
    symptoms:        '',
    duration:        '',
    severity:        5,
    medical_history: '',
  })

  useEffect(() => {
    const loadAppointments = async () => {
      try {
        const res = await api.get('/appointments/')
        // Rendez-vous à venir (ou commencés depuis moins de 2 h), du plus proche au plus lointain
        const limit = Date.now() - 2 * 60 * 60 * 1000
        const upcoming = (res.data as Appointment[])
          .filter(a => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.scheduled_at).getTime() >= limit)
          .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())
        setAppointments(upcoming)
        const wanted = new URLSearchParams(window.location.search).get('appointment_id')
        const initial = upcoming.find(a => a.id === wanted) || upcoming[0]
        if (initial) setForm(f => ({ ...f, appointment_id: initial.id }))
      } catch {
        setError(t('auth.error'))
      } finally {
        setLoadingAppointments(false)
      }
    }
    loadAppointments()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const appointmentLabel = (a: Appointment) => {
    const date = new Date(a.scheduled_at)
    const when = `${date.toLocaleDateString(dateLocale, { weekday: 'short', day: 'numeric', month: 'short' })} ${date.toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit' })}`
    return a.doctor_name ? `${when} · ${a.doctor_name}` : when
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSent(false)

    try {
      await api.post('/triage/', form)
      setSent(true)
    } catch (err: any) {
      const detail = err.response?.data?.detail
      setError(typeof detail === 'string' ? detail : t('auth.error'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen" style={{ background: 'var(--background)' }}>
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Medivio" style={{ width: 36, height: 36, objectFit: 'contain' }} />
            <span className="text-lg font-extrabold text-[#0B1F4B] hidden sm:block">Medivio</span>
          </div>
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
            <button
              onClick={() => router.push('/dashboard')}
              className="text-sm text-gray-500 hover:text-blue-600 transition font-medium"
            >
              {t('triage.back')}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-1">
            <img src="/icons/notes_full-removebg.png" alt="" style={{ width: 48, height: 48, objectFit: 'contain' }} />
            <h2 className="text-2xl font-bold text-gray-900">{t('triage.title')}</h2>
          </div>
          <p className="text-gray-500 text-sm mt-1">{t('triage.subtitle')}</p>
          <div className="mt-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-800 flex gap-2">
            <span className="mt-0.5">⚠️</span>
            <span>
              <strong>{t('triage.disclaimerTitle')}</strong> {t('triage.disclaimer')}{' '}
              <a href="tel:15" className="font-bold underline">{t('triage.call15')}</a>
            </span>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-xl mb-5 text-sm flex items-center gap-2">
            <span>⚠️</span> {error}
          </div>
        )}

        {sent && (
          <div className="border border-green-200 bg-green-50 text-green-800 rounded-2xl p-6 mb-6 animate-fade-in">
            <h3 className="font-bold text-lg mb-2">{t('triage.sentTitle')}</h3>
            <p className="text-sm mb-4">{t('triage.sentDesc')}</p>
            <div className="bg-white bg-opacity-60 rounded-xl p-4 space-y-2">
              <p className="font-semibold text-sm">{t('triage.recap')}</p>
              <p className="text-sm"><span className="font-medium">{t('triage.symptoms')} :</span> {form.symptoms}</p>
              <p className="text-sm"><span className="font-medium">{t('triage.duration')} :</span> {form.duration}</p>
              <p className="text-sm"><span className="font-medium">{t('triage.severity')} :</span> {form.severity}/10</p>
              {form.medical_history && (
                <p className="text-sm"><span className="font-medium">{t('triage.history')} :</span> {form.medical_history}</p>
              )}
            </div>
            <button
              onClick={() => router.push('/dashboard')}
              className="btn-primary w-full mt-4"
            >
              {t('video.backToDashboard')}
            </button>
          </div>
        )}

        {!sent && !loadingAppointments && !error && appointments.length === 0 && (
          <div className="card p-6 text-center">
            <p className="text-sm text-gray-600 mb-4">{t('triage.noAppointment')}</p>
            <button onClick={() => router.push('/appointments/new')} className="btn-primary w-full py-3 text-base">
              {t('triage.bookAppointment')}
            </button>
          </div>
        )}

        {!sent && appointments.length > 0 && (
          <div className="card p-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('triage.appointmentId')}
                </label>
                <select
                  required
                  value={form.appointment_id}
                  onChange={(e) => setForm({ ...form, appointment_id: e.target.value })}
                  className="input-field"
                >
                  <option value="" disabled>{t('triage.appointmentSelect')}</option>
                  {appointments.map((a) => (
                    <option key={a.id} value={a.id}>{appointmentLabel(a)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('triage.symptoms')}
                </label>
                <textarea
                  required
                  rows={4}
                  value={form.symptoms}
                  onChange={(e) => setForm({ ...form, symptoms: e.target.value })}
                  className="input-field"
                  placeholder={t('triage.symptomsPlaceholder')}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('triage.duration')}
                </label>
                <input
                  type="text"
                  required
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  className="input-field"
                  placeholder={t('triage.durationPlaceholder')}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('triage.severity')} : <span className="text-blue-600 font-bold">{form.severity}/10</span>
                </label>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={form.severity}
                  onChange={(e) => setForm({ ...form, severity: parseInt(e.target.value) })}
                  className="w-full accent-blue-600"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>{t('triage.mild')}</span>
                  <span>{t('triage.severe')}</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('triage.history')}
                </label>
                <textarea
                  rows={2}
                  value={form.medical_history}
                  onChange={(e) => setForm({ ...form, medical_history: e.target.value })}
                  className="input-field"
                  placeholder={t('triage.historyPlaceholder')}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3 text-base"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="animate-spin">⟳</span> {t('triage.analyzing')}
                  </span>
                ) : t('triage.analyzeButton')}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  )
}