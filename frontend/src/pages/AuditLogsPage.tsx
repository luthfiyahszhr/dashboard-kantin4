import { useEffect, useState, type FormEvent } from 'react'
import { getAuditLog, getAuditLogs, type AuditLog, type AuditLogList } from '../api/auditLogs'
import { getErrorMessage } from '../api/client'
import { EmptyState } from '../components/EmptyState'
import { ErrorState } from '../components/ErrorState'
import { Pagination } from '../components/Pagination'
import { Spinner } from '../components/Spinner'

const pageSize = 5

export function AuditLogsPage() {
  const [targetIdInput, setTargetIdInput] = useState('')
  const [userIdInput, setUserIdInput] = useState('')
  const [filters, setFilters] = useState<{ targetId?: number; userId?: number }>({})
  const [page, setPage] = useState(1)
  const [retry, setRetry] = useState(0)
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const [result, setResult] = useState<AuditLogList | null>(null)
  const [requestIssue, setRequestIssue] = useState<{ key: string; message: string } | null>(null)
  const [detailId, setDetailId] = useState<number | null>(null)
  const requestKey = JSON.stringify([page, filters.targetId, filters.userId, retry])
  const loading = loadedKey !== requestKey
  const error = requestIssue?.key === requestKey ? requestIssue.message : ''

  useEffect(() => {
    let active = true
    getAuditLogs({ page, pageSize, ...filters })
      .then((data) => { if (active) setResult(data) })
      .catch((requestError: unknown) => {
        if (active) setRequestIssue({ key: requestKey, message: getErrorMessage(requestError) })
      })
      .finally(() => { if (active) setLoadedKey(requestKey) })
    return () => { active = false }
  }, [filters, page, requestKey])

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFilters({
      ...(targetIdInput ? { targetId: Number(targetIdInput) } : {}),
      ...(userIdInput ? { userId: Number(userIdInput) } : {}),
    })
    setPage(1)
  }

  const clearFilters = () => {
    setTargetIdInput('')
    setUserIdInput('')
    setFilters({})
    setPage(1)
  }

  return (
    <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-800">Administrasi</p>
      <h1 className="mt-2 font-display text-4xl text-emerald-950">Audit Log</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Riwayat aktivitas autentikasi yang tersimpan di database.</p>

      <form onSubmit={applyFilters} className="mt-7 grid gap-4 rounded-lg border border-emerald-950/10 bg-white p-5 shadow-sm sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
        <label className="text-sm font-semibold text-slate-700">
          Target ID
          <input type="number" min="1" step="1" value={targetIdInput} onChange={(event) => setTargetIdInput(event.target.value)} className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          User ID
          <input type="number" min="1" step="1" value={userIdInput} onChange={(event) => setUserIdInput(event.target.value)} className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" />
        </label>
        <button type="submit" className="rounded-md bg-emerald-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800">Terapkan filter</button>
        <button type="button" onClick={clearFilters} className="rounded-md border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Reset</button>
      </form>

      <section className="mt-6 rounded-lg border border-emerald-950/10 bg-white p-5 shadow-sm sm:p-6">
        {loading ? <Spinner label="Memuat audit log" /> : error ? (
          <ErrorState message={error} onRetry={() => setRetry((current) => current + 1)} />
        ) : result?.items.length ? (
          <>
            <div className="mb-4 text-sm text-slate-600">Total catatan: <strong>{result.pagination.total}</strong></div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-3 py-3">Waktu</th>
                    <th className="px-3 py-3">Pengguna</th>
                    <th className="px-3 py-3">Aksi</th>
                    <th className="px-3 py-3">Target</th>
                    <th className="px-3 py-3">Target ID</th>
                    <th className="px-3 py-3">Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {result.items.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100 last:border-0">
                      <td className="whitespace-nowrap px-3 py-3">{new Date(item.createdAt).toLocaleString()}</td>
                      <td className="px-3 py-3"><span className="block font-semibold text-slate-900">{item.userName}</span><span className="text-xs text-slate-500">{item.userEmail}</span></td>
                      <td className="px-3 py-3"><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-900">{item.action}</span></td>
                      <td className="px-3 py-3">{item.targetTable}</td>
                      <td className="px-3 py-3">{item.targetId}</td>
                      <td className="px-3 py-3"><button type="button" onClick={() => setDetailId(item.id)} className="font-bold text-emerald-800 underline underline-offset-2 hover:text-emerald-950">Lihat</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-5">
              <Pagination page={result.pagination.page} pageCount={result.pagination.totalPages} onChange={setPage} />
            </div>
          </>
        ) : (
          <EmptyState title="Belum ada catatan audit" message="Catatan akan muncul setelah aktivitas login atau logout." />
        )}
      </section>
      {detailId !== null && <AuditLogDetailModal id={detailId} onClose={() => setDetailId(null)} />}
    </main>
  )
}

function AuditLogDetailModal({ id, onClose }: { id: number; onClose: () => void }) {
  const [loadedDetail, setLoadedDetail] = useState<{ key: string; value: AuditLog } | null>(null)
  const [requestIssue, setRequestIssue] = useState<{ key: string; message: string } | null>(null)
  const [retry, setRetry] = useState(0)
  const requestKey = `${id}:${retry}`
  const detail = loadedDetail?.key === requestKey ? loadedDetail.value : null
  const error = requestIssue?.key === requestKey ? requestIssue.message : ''

  useEffect(() => {
    let active = true
    getAuditLog(id)
      .then((data) => { if (active) setLoadedDetail({ key: requestKey, value: data }) })
      .catch((requestError: unknown) => {
        if (active) setRequestIssue({ key: requestKey, message: getErrorMessage(requestError) })
      })
    return () => { active = false }
  }, [id, requestKey])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="audit-detail-title">
        <div className="flex items-start justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Catatan #{id}</p><h2 id="audit-detail-title" className="mt-1 font-display text-2xl text-emerald-950">Detail audit</h2></div>
          <button type="button" onClick={onClose} className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Tutup</button>
        </div>
        {error ? <div className="mt-5"><ErrorState message={error} onRetry={() => setRetry((current) => current + 1)} /></div> : !detail ? (
          <div className="mt-6"><Spinner label="Mengambil detail audit" /></div>
        ) : (
          <>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              <div><dt className="text-xs font-bold uppercase text-slate-500">Pengguna</dt><dd className="mt-1 font-semibold">{detail.userName} ({detail.userEmail})</dd></div>
              <div><dt className="text-xs font-bold uppercase text-slate-500">User ID</dt><dd className="mt-1">{detail.userId}</dd></div>
              <div><dt className="text-xs font-bold uppercase text-slate-500">Aksi</dt><dd className="mt-1 font-semibold">{detail.action}</dd></div>
              <div><dt className="text-xs font-bold uppercase text-slate-500">Waktu</dt><dd className="mt-1">{new Date(detail.createdAt).toLocaleString()}</dd></div>
              <div><dt className="text-xs font-bold uppercase text-slate-500">Target</dt><dd className="mt-1">{detail.targetTable} #{detail.targetId}</dd></div>
              <div><dt className="text-xs font-bold uppercase text-slate-500">IP address</dt><dd className="mt-1 break-all">{String(detail.metadata.ip_address ?? 'Tidak tersedia')}</dd></div>
              <div className="sm:col-span-2"><dt className="text-xs font-bold uppercase text-slate-500">User agent</dt><dd className="mt-1 break-all text-sm">{String(detail.metadata.user_agent ?? 'Tidak tersedia')}</dd></div>
            </dl>
            <div className="mt-6">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Metadata</h3>
              <pre className="mt-2 overflow-x-auto rounded-md bg-slate-50 p-4 text-xs leading-5 text-slate-800">{JSON.stringify(detail.metadata, null, 2)}</pre>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
