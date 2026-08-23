import { useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAdminTheme } from '../../components/layout/AdminLayout';
import { musicApi } from '../../api/music.api';

const SOURCE_LABEL = { upload: 'Upload', youtube: 'YouTube' };

function SourceIcon({ type, color }) {
  if (type === 'youtube') {
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
      </svg>
    );
  }
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-2v13M9 19a3 3 0 11-6 0 3 3 0 016 0zm12-2a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

export default function AdminMusicPage() {
  const HW = useAdminTheme();
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  const [mode, setMode] = useState('upload'); // 'upload' | 'youtube'
  const [title, setTitle] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-music-tracks'],
    queryFn: () => musicApi.listTracks().then((r) => r.data?.results || r.data || []),
  });

  const resetForm = () => {
    setTitle('');
    setYoutubeUrl('');
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const uploadMutation = useMutation({
    mutationFn: () =>
      mode === 'upload'
        ? musicApi.uploadFile(selectedFile, title)
        : musicApi.uploadYoutube(youtubeUrl, title),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-music-tracks']);
      toast.success('Track added and set as active');
      resetForm();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not add track'),
  });

  const activateMutation = useMutation({
    mutationFn: (id) => musicApi.activateTrack(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-music-tracks']);
      toast.success('Track activated');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not activate track'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => musicApi.deleteTrack(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-music-tracks']);
      toast.success('Track deleted');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not delete track'),
  });

  const clearActiveMutation = useMutation({
    mutationFn: () => musicApi.clearActiveTrack(),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-music-tracks']);
      toast.success('Music turned off');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not turn off music'),
  });

  const activeTrack = data?.find((t) => t.is_active);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'upload' && !selectedFile) {
      toast.error('Choose an MP3 file first');
      return;
    }
    if (mode === 'youtube' && !youtubeUrl.trim()) {
      toast.error('Paste a YouTube URL first');
      return;
    }
    uploadMutation.mutate();
  };

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl fire-text tracking-tight">Site Music</h1>
          <p className="text-sm mt-0.5" style={{ color: HW.muted }}>
            Manage the background music that plays on the storefront. Adding a new track makes it active immediately.
          </p>
        </div>

        {activeTrack ? (
          <div className="flex items-center gap-3 flex-shrink-0">
            <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: HW.muted }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#10b981' }} />
              Playing: {activeTrack.title}
            </span>
            <button onClick={() => clearActiveMutation.mutate()} disabled={clearActiveMutation.isLoading}
              className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
              style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.25)' }}>
              {clearActiveMutation.isLoading ? 'Turning off…' : 'Turn Off Music'}
            </button>
          </div>
        ) : (
          !isLoading && data?.length > 0 && (
            <span className="text-xs flex-shrink-0" style={{ color: HW.dimmed }}>Music is off — activate a track below to turn it back on</span>
          )
        )}
      </div>

      {/* Add track form */}
      <div className="rounded-xl p-6" style={{ background: HW.card, border: `1px solid ${HW.border}` }}>
        <div className="flex items-center gap-2 mb-5">
          {['upload', 'youtube'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              style={mode === m
                ? { background: HW.activeBorder, color: '#fff' }
                : { background: HW.hover, color: HW.muted, border: `1px solid ${HW.borderInner}` }}>
              {m === 'upload' ? 'Upload MP3' : 'Paste YouTube URL'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="label-dark">Title (optional)</label>
            <input type="text" className="input-dark" placeholder="Leave blank to auto-fill"
              value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          {mode === 'upload' ? (
            <div className="md:col-span-3">
              <label className="label-dark">MP3 file</label>
              <input ref={fileInputRef} type="file" accept="audio/*" className="input-dark"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} />
            </div>
          ) : (
            <div className="md:col-span-3">
              <label className="label-dark">YouTube URL</label>
              <input type="url" className="input-dark" placeholder="https://www.youtube.com/watch?v=..."
                value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} />
            </div>
          )}

          <div className="md:col-span-3 flex items-center gap-3">
            <button type="submit" disabled={uploadMutation.isLoading}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors disabled:opacity-60"
              style={{ background: HW.activeBorder, color: '#fff' }}>
              {uploadMutation.isLoading
                ? (mode === 'youtube' ? 'Converting… this can take up to 30 seconds' : 'Uploading…')
                : 'Add Track'}
            </button>
            {uploadMutation.isLoading && (
              <span className="text-xs" style={{ color: HW.muted }}>Please don't close this page.</span>
            )}
          </div>
        </form>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => <div key={i} className="h-14 rounded-xl animate-pulse" style={{ background: HW.card }} />)}
        </div>
      )}

      {/* Empty */}
      {!isLoading && !data?.length && (
        <div className="text-center py-20 rounded-xl" style={{ background: HW.card, border: `1px dashed ${HW.border}` }}>
          <p className="font-semibold text-sm" style={{ color: HW.dimmed }}>No tracks yet</p>
          <p className="text-xs mt-1" style={{ color: HW.dimmed }}>Add your first background track above</p>
        </div>
      )}

      {/* History table */}
      {!isLoading && data?.length > 0 && (
        <div className="rounded-xl overflow-hidden" style={{ background: HW.card, border: `1px solid ${HW.border}` }}>
          <table className="w-full text-sm">
            <thead style={{ background: HW.theadBg }}>
              <tr>
                {['Title', 'Source', 'Added', 'Status', ''].map((label, i) => (
                  <th key={i} className="text-left px-5 py-3 text-[10px] font-semibold uppercase tracking-wider"
                    style={{ color: HW.muted, borderBottom: `1px solid ${HW.borderInner}` }}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((track) => (
                <tr key={track.id} className="transition-colors"
                  style={{ borderTop: `1px solid ${HW.borderInner}` }}
                  onMouseEnter={(e) => e.currentTarget.style.background = HW.hover}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>

                  <td className="px-5 py-4 font-medium" style={{ color: HW.text }}>{track.title}</td>

                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: HW.muted }}>
                      <SourceIcon type={track.source_type} color={HW.muted} />
                      {SOURCE_LABEL[track.source_type] || track.source_type}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-xs tabular-nums" style={{ color: HW.muted }}>
                    {new Date(track.created_at).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>

                  <td className="px-5 py-4">
                    {track.is_active ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase border"
                        style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', borderColor: 'rgba(16,185,129,0.25)' }}>
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#10b981' }} />
                        Active
                      </span>
                    ) : (
                      <span className="text-[10px] uppercase font-semibold" style={{ color: HW.dimmed }}>Inactive</span>
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      {!track.is_active && (
                        <button
                          onClick={() => activateMutation.mutate(track.id)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                          style={{ background: HW.card, color: '#10b981', border: `1px solid ${HW.border}` }}>
                          Activate
                        </button>
                      )}
                      <button
                        onClick={() => { if (window.confirm(`Delete "${track.title}"?`)) deleteMutation.mutate(track.id); }}
                        disabled={track.is_active}
                        title={track.is_active ? 'Activate another track before deleting this one' : ''}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        style={{ background: HW.card, color: '#ef4444', border: `1px solid ${HW.border}` }}>
                        Delete
                      </button>
                    </div>
                  </td>

                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
