import { Fragment, useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAdminTheme } from '../../components/layout/AdminLayout';
import { musicApi } from '../../api/music.api';
import { siteSettingsApi } from '../../api/siteSettings.api';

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

function formatTime(seconds) {
  if (seconds == null || !Number.isFinite(seconds)) return '--:--';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function AdminMusicPage() {
  const HW = useAdminTheme();
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  const [mode, setMode] = useState('upload'); // 'upload' | 'youtube'
  const [title, setTitle] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [expandedTrackId, setExpandedTrackId] = useState(null);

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

      <VolumeControl HW={HW} />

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
              {data.map((track) => {
                const hasLoopRange = track.loop_start_seconds != null && track.loop_end_seconds != null;
                const isExpanded = expandedTrackId === track.id;
                return (
                <Fragment key={track.id}>
                  <tr className="transition-colors"
                    style={{ borderTop: `1px solid ${HW.borderInner}` }}
                    onMouseEnter={(e) => e.currentTarget.style.background = HW.hover}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>

                    <td className="px-5 py-4 font-medium" style={{ color: HW.text }}>
                      <EditableTitle HW={HW} track={track} />
                      <div className="text-[10px] font-normal mt-0.5" style={{ color: HW.dimmed }}>
                        {hasLoopRange
                          ? `Loops ${formatTime(track.loop_start_seconds)}–${formatTime(track.loop_end_seconds)}`
                          : 'Loops full track'}
                      </div>
                    </td>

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
                        <button
                          onClick={() => setExpandedTrackId(isExpanded ? null : track.id)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                          style={isExpanded
                            ? { background: HW.activeBorder, color: '#fff' }
                            : { background: HW.card, color: HW.text, border: `1px solid ${HW.border}` }}>
                          Loop
                        </button>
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
                  {isExpanded && (
                    <tr style={{ borderTop: `1px solid ${HW.borderInner}` }}>
                      <td colSpan={5} className="px-5 py-4" style={{ background: HW.hover }}>
                        <LoopRangeEditor HW={HW} track={track} onClose={() => setExpandedTrackId(null)} />
                      </td>
                    </tr>
                  )}
                </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Storefront playback volume — the only volume/mute control that exists
// anywhere for this feature. Visitors get no UI for it at all by design;
// they just hear whatever level is saved here (or nothing, if "Turn Off
// Music" above is active).
function VolumeControl({ HW }) {
  const queryClient = useQueryClient();
  const [volume, setVolume] = useState(35);
  const [hydrated, setHydrated] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const { data } = useQuery({
    queryKey: ['admin-site-settings'],
    queryFn: () => siteSettingsApi.getSettings().then((r) => r.data),
  });

  useEffect(() => {
    if (data && !hydrated) {
      setVolume(data.music_volume ?? 35);
      setHydrated(true);
    }
  }, [data, hydrated]);

  const isDirty = data ? volume !== (data.music_volume ?? 35) : false;

  const saveMutation = useMutation({
    mutationFn: (payload) => siteSettingsApi.updateSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-site-settings']);
      queryClient.invalidateQueries(['public-site-settings']);
      toast.success('Volume saved');
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not save volume'),
  });

  return (
    <div className="rounded-xl p-6" style={{ background: HW.card, border: `1px solid ${HW.border}` }}>
      <div className="flex items-center justify-between mb-1">
        <h2 className="font-semibold text-sm" style={{ color: HW.text }}>Playback Volume</h2>
        <span className="text-xs font-mono tabular-nums" style={{ color: HW.muted }}>{volume}%</span>
      </div>
      <p className="text-[11px] mb-4" style={{ color: HW.dimmed }}>
        Applies to whatever visitors hear on the storefront — there's no volume control on the site itself, only here.
      </p>
      <div className="flex items-center gap-3">
        <input
          type="range" min={0} max={100} step={1} value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          className="flex-1"
          style={{ accentColor: HW.activeBorder }}
        />
        <button
          type="button"
          onClick={() => saveMutation.mutate({ music_volume: volume })}
          disabled={!isDirty || saveMutation.isLoading}
          className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50 flex-shrink-0"
          style={{ background: HW.activeBorder, color: '#fff' }}
        >
          {saveMutation.isLoading ? 'Saving…' : justSaved ? 'Saved ✓' : 'Save'}
        </button>
      </div>
    </div>
  );
}

// Click-to-rename track title — no separate edit mode toggle, the text
// itself becomes the input. Saves on Enter/blur, reverts on Escape.
function EditableTitle({ HW, track }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(track.title);
  const inputRef = useRef(null);

  const renameMutation = useMutation({
    mutationFn: (title) => musicApi.renameTrack(track.id, title),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-music-tracks']);
      queryClient.invalidateQueries(['active-track']);
      toast.success('Renamed');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Could not rename');
      setValue(track.title);
    },
  });

  const startEditing = () => {
    setValue(track.title);
    setEditing(true);
    setTimeout(() => inputRef.current?.select(), 0);
  };

  const commit = () => {
    setEditing(false);
    const trimmed = value.trim();
    if (!trimmed) { setValue(track.title); return; }
    if (trimmed !== track.title) renameMutation.mutate(trimmed);
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); commit(); }
          if (e.key === 'Escape') { setValue(track.title); setEditing(false); }
        }}
        className="w-full bg-transparent border-b outline-none text-sm font-medium"
        style={{ color: HW.text, borderColor: HW.activeBorder }}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={startEditing}
      title="Click to rename"
      className="text-left cursor-text hover:underline decoration-dotted underline-offset-2"
    >
      {track.title}
    </button>
  );
}

// Picks which portion of a track actually repeats — e.g. skip a quiet
// intro and loop just the chorus. Duration is read client-side (the
// backend never probes uploaded MP3s for it), via a hidden <audio> element
// that also doubles as the "Preview" player.
function LoopRangeEditor({ HW, track, onClose }) {
  const queryClient = useQueryClient();
  const previewRef = useRef(null);
  const [duration, setDuration] = useState(track.duration_seconds || 0);
  const [durationReady, setDurationReady] = useState(!!track.duration_seconds);
  const [start, setStart] = useState(track.loop_start_seconds ?? 0);
  const [end, setEnd] = useState(track.loop_end_seconds ?? (track.duration_seconds || 0));
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    const audio = previewRef.current;
    if (!audio) return;
    const onLoaded = () => {
      setDuration(audio.duration);
      setDurationReady(true);
      setEnd((e) => (e > 0 ? e : audio.duration));
    };
    audio.addEventListener('loadedmetadata', onLoaded);
    return () => audio.removeEventListener('loadedmetadata', onLoaded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const audio = previewRef.current;
    if (!audio || !previewing) return;
    const onTimeUpdate = () => {
      if (audio.currentTime >= end) { audio.pause(); setPreviewing(false); }
    };
    audio.addEventListener('timeupdate', onTimeUpdate);
    return () => audio.removeEventListener('timeupdate', onTimeUpdate);
  }, [previewing, end]);

  const togglePreview = () => {
    const audio = previewRef.current;
    if (!audio) return;
    if (previewing) {
      audio.pause();
      setPreviewing(false);
    } else {
      audio.currentTime = start;
      audio.play().catch(() => {});
      setPreviewing(true);
    }
  };

  const saveMutation = useMutation({
    mutationFn: (payload) => musicApi.setLoopRange(track.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-music-tracks']);
      queryClient.invalidateQueries(['active-track']);
      toast.success('Loop range saved');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not save loop range'),
  });

  const clearMutation = useMutation({
    mutationFn: () => musicApi.setLoopRange(track.id, { loop_start_seconds: null, loop_end_seconds: null }),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-music-tracks']);
      queryClient.invalidateQueries(['active-track']);
      toast.success('Now loops the full track');
      setStart(0);
      setEnd(duration);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not clear loop range'),
  });

  const startPct = duration > 0 ? (start / duration) * 100 : 0;
  const endPct = duration > 0 ? (end / duration) * 100 : 100;
  const invalid = end <= start;

  return (
    <div className="max-w-lg">
      <audio ref={previewRef} src={track.file_url} preload="metadata" />

      {!durationReady ? (
        <p className="text-xs" style={{ color: HW.dimmed }}>Loading track length…</p>
      ) : (
        <>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold" style={{ color: HW.text }}>Loop window</span>
            <span className="text-[11px] font-mono tabular-nums" style={{ color: HW.muted }}>
              {formatTime(start)} – {formatTime(end)} <span style={{ color: HW.dimmed }}>/ {formatTime(duration)}</span>
            </span>
          </div>

          {/* Selected-region indicator */}
          <div className="relative h-2 rounded-full mb-3" style={{ background: HW.border }}>
            <div className="absolute top-0 h-2 rounded-full" style={{ background: HW.activeBorder, left: `${startPct}%`, width: `${Math.max(0, endPct - startPct)}%` }} />
          </div>

          <div className="space-y-2.5 mb-4">
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-semibold w-8 flex-shrink-0" style={{ color: HW.dimmed }}>Start</span>
              <input type="range" min={0} max={duration} step={0.5} value={start}
                onChange={(e) => setStart(Math.min(Number(e.target.value), end - 0.5))}
                className="flex-1" style={{ accentColor: HW.activeBorder }} />
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-semibold w-8 flex-shrink-0" style={{ color: HW.dimmed }}>End</span>
              <input type="range" min={0} max={duration} step={0.5} value={end}
                onChange={(e) => setEnd(Math.max(Number(e.target.value), start + 0.5))}
                className="flex-1" style={{ accentColor: HW.activeBorder }} />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button type="button" onClick={togglePreview}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              style={{ background: HW.card, color: HW.text, border: `1px solid ${HW.border}` }}>
              {previewing ? 'Stop preview' : 'Preview'}
            </button>
            <button type="button"
              onClick={() => saveMutation.mutate({ loop_start_seconds: start, loop_end_seconds: end })}
              disabled={invalid || saveMutation.isLoading}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
              style={{ background: HW.activeBorder, color: '#fff' }}>
              {saveMutation.isLoading ? 'Saving…' : 'Save loop range'}
            </button>
            <button type="button" onClick={() => clearMutation.mutate()} disabled={clearMutation.isLoading}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
              style={{ background: 'transparent', color: HW.dimmed }}>
              Use full track
            </button>
            <button type="button" onClick={onClose}
              className="ml-auto px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              style={{ background: 'transparent', color: HW.dimmed }}>
              Close
            </button>
          </div>
        </>
      )}
    </div>
  );
}
