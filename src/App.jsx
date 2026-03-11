import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Play,
  Search,
  UploadCloud,
  Youtube,
} from 'lucide-react';

export default function App() {
  const [historyData, setHistoryData] = useState(null);
  const [fileName, setFileName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [liveTitle, setLiveTitle] = useState(null);
  const [isLoadingTitle, setIsLoadingTitle] = useState(false);
  const [uniqueChannels, setUniqueChannels] = useState([]);
  const [filteredSuggestions, setFilteredSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const extractVideoId = (url, text = '') => {
    const regExp =
      /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))([\w-]{11})/;
    let match = url ? url.match(regExp) : null;
    if (match?.[1]) return match[1];

    match = text ? text.match(regExp) : null;
    return match?.[1] ?? null;
  };

  const cleanTitle = (title) => {
    if (!title) return 'Unknown Video';

    let clean = title.replace(/^(Watched|Viewed)\s+/i, '');
    const urlRegex = /(https?:\/\/[^\s]+)/g;

    if (clean.match(urlRegex)) {
      clean = clean.replace(urlRegex, '').trim();
      if (
        clean === '' ||
        clean.match(/^[^a-zA-Z0-9]*$/) ||
        clean.toLowerCase().includes('watch this video here')
      ) {
        return 'Title Not Saved by Google (Embedded Video)';
      }
    }

    return clean;
  };

  const formatDate = (isoString) => {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  };

  const handleFileUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/json' && !file.name.endsWith('.json')) {
      setError('Please upload a valid JSON file.');
      setHistoryData(null);
      setUniqueChannels([]);
      return;
    }

    setIsProcessing(true);
    setError('');
    setFileName(file.name);
    setResult(null);
    setHasSearched(false);
    setShowSuggestions(false);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result);
        if (!Array.isArray(data)) {
          throw new Error('Invalid format. Expected an array of videos.');
        }

        setHistoryData(data);

        const channels = new Set();
        data.forEach((item) => {
          const channelName = item?.subtitles?.[0]?.name;
          if (channelName) channels.add(channelName);
        });

        setUniqueChannels(Array.from(channels).sort((a, b) => a.localeCompare(b)));
      } catch {
        setError(
          'Failed to parse the JSON file. Are you sure this is your watch-history.json from Google Takeout?',
        );
        setHistoryData(null);
        setUniqueChannels([]);
      } finally {
        setIsProcessing(false);
      }
    };

    reader.onerror = () => {
      setError('Error reading the file.');
      setIsProcessing(false);
    };

    reader.readAsText(file);
  };

  const handleSearch = (e, directQuery = null) => {
    if (e) e.preventDefault();

    const activeQuery = directQuery ?? searchQuery;
    if (!historyData || !activeQuery.trim()) return;

    setHasSearched(true);
    setShowSuggestions(false);

    const query = activeQuery.toLowerCase().trim();
    const channelVideos = historyData.filter((item) => {
      const channelName = item?.subtitles?.[0]?.name?.toLowerCase();
      return channelName ? channelName.includes(query) : false;
    });

    if (channelVideos.length === 0) {
      setResult(null);
      return;
    }

    channelVideos.sort((a, b) => new Date(a.time) - new Date(b.time));
    setResult(channelVideos[0]);
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);

    if (value.trim().length > 0 && uniqueChannels.length > 0) {
      const filtered = uniqueChannels
        .filter((channel) => channel.toLowerCase().includes(value.toLowerCase()))
        .slice(0, 8);
      setFilteredSuggestions(filtered);
      setShowSuggestions(true);
      return;
    }

    setFilteredSuggestions([]);
    setShowSuggestions(false);
  };

  const handleSuggestionClick = (channelName) => {
    setSearchQuery(channelName);
    setShowSuggestions(false);
    handleSearch(null, channelName);
  };

  useEffect(() => {
    if (!result) {
      setLiveTitle(null);
      setIsLoadingTitle(false);
      return undefined;
    }

    const videoId = extractVideoId(result.titleUrl, result.title);
    if (!videoId) {
      setLiveTitle(null);
      setIsLoadingTitle(false);
      return undefined;
    }

    let ignore = false;
    const controller = new AbortController();

    setIsLoadingTitle(true);
    setLiveTitle(null);

    fetch(`https://noembed.com/embed?url=https://www.youtube.com/watch?v=${videoId}`, {
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data) => {
        if (!ignore && data?.title) {
          setLiveTitle(data.title);
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.error('Could not fetch live title', err);
        }
      })
      .finally(() => {
        if (!ignore) setIsLoadingTitle(false);
      });

    return () => {
      ignore = true;
      controller.abort();
    };
  }, [result]);

  return (
    <div className="relative flex min-h-screen flex-col items-center overflow-hidden bg-gradient-to-br from-[#2a081a] via-[#050505] to-[#12052a] px-4 py-16 font-sans text-neutral-200 selection:bg-rose-500/30 selection:text-rose-200 sm:px-6">
      <div className="pointer-events-none absolute top-[-10%] left-[-5%] h-[800px] w-[800px] rounded-full bg-rose-900/20 blur-[150px] mix-blend-screen" />
      <div className="pointer-events-none absolute right-[-5%] bottom-[-10%] h-[800px] w-[800px] rounded-full bg-violet-900/20 blur-[150px] mix-blend-screen" />
      <div className="pointer-events-none absolute top-[30%] left-[50%] h-[600px] w-[1000px] -translate-x-1/2 rounded-full bg-fuchsia-900/10 blur-[150px] mix-blend-screen" />

      <header className="z-10 mb-12 flex w-full max-w-2xl flex-col items-center text-center">
        <div className="mb-6 inline-flex items-center justify-center rounded-3xl border border-white/[0.05] bg-white/[0.03] p-4 shadow-2xl backdrop-blur-xl">
          <Youtube className="h-12 w-12 text-red-500 drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]" />
        </div>
        <h1 className="mb-4 bg-gradient-to-b from-white to-neutral-500 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent md:text-5xl">
          FirstWatch Finder
        </h1>
        <p className="mx-auto max-w-md text-lg text-neutral-400">
          Discover the very first video you ever watched from any creator.
        </p>
      </header>

      <main className="z-10 flex w-full max-w-2xl flex-col items-center space-y-8">
        <section className="flex w-full flex-col items-center rounded-[2rem] border border-white/[0.05] bg-white/[0.02] p-8 shadow-2xl backdrop-blur-xl transition-all duration-500 hover:bg-white/[0.03] md:p-10">
          <div className="mb-8 w-full max-w-md">
            <h2 className="mb-4 text-center text-xl font-medium text-white">Load Your History</h2>
            <div className="mx-auto mb-6 flex w-fit items-center justify-center gap-2 rounded-full border border-white/[0.02] bg-white/[0.02] px-4 py-2 text-xs text-neutral-500">
              <Clock className="h-3 w-3" /> Processed locally. No data leaves your device.
            </div>
            <div className="rounded-2xl border border-white/[0.05] bg-black/20 p-5 text-sm shadow-inner">
              <h3 className="mb-3 flex items-center gap-2 font-medium text-neutral-200">
                <Youtube className="h-4 w-4 text-red-500" />
                How to get your file:
              </h3>
              <ol className="list-decimal space-y-2 pl-5 text-neutral-400 marker:text-neutral-600">
                <li>
                  Go to{' '}
                  <a
                    href="https://takeout.google.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-red-400 transition-colors hover:text-red-300"
                  >
                    Google Takeout
                  </a>
                  .
                </li>
                <li>
                  Deselect all, then select only{' '}
                  <strong className="font-medium text-neutral-300">YouTube and YouTube Music</strong>.
                </li>
                <li>
                  Click "Multiple formats" and ensure "History" is set to{' '}
                  <strong className="font-medium text-neutral-300">JSON</strong>.
                </li>
                <li>
                  Export, download, and extract the zip to find{' '}
                  <code className="rounded border border-white/[0.05] bg-white/[0.05] px-1.5 py-0.5 text-xs text-red-400">
                    watch-history.json
                  </code>
                  .
                </li>
              </ol>
            </div>
          </div>

          <label className="group relative flex h-48 w-full max-w-md cursor-pointer flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed border-neutral-700/50 bg-black/20 transition-all duration-300 hover:border-red-500/50 hover:bg-black/40">
            <div className="absolute inset-0 bg-gradient-to-b from-red-500/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            <div className="z-10 flex flex-col items-center justify-center p-6 text-center">
              {isProcessing ? (
                <div className="mb-4 h-10 w-10 animate-spin rounded-full border-b-2 border-red-500" />
              ) : historyData ? (
                <div className="mb-4 rounded-full border border-green-500/20 bg-green-500/10 p-3">
                  <CheckCircle2 className="h-8 w-8 text-green-500" />
                </div>
              ) : (
                <div className="mb-4 rounded-full border border-white/[0.05] bg-white/[0.05] p-4 transition-transform duration-300 group-hover:scale-110">
                  <UploadCloud className="h-8 w-8 text-neutral-400 transition-colors group-hover:text-red-400" />
                </div>
              )}
              <p className="mb-1 text-sm font-medium text-neutral-300">
                {isProcessing
                  ? 'Analyzing timeline...'
                  : historyData
                    ? 'History loaded successfully!'
                    : 'Click to upload JSON'}
              </p>
              <p className="text-xs text-neutral-600">
                {fileName || 'Drag and drop your file here'}
                {historyData && (
                  <span className="mt-1 block text-green-500/70">
                    {historyData.length.toLocaleString()} videos indexed
                  </span>
                )}
              </p>
            </div>
            <input type="file" accept=".json" className="hidden" onChange={handleFileUpload} />
          </label>

          {error && (
            <div className="mt-6 flex w-full max-w-md items-center justify-center gap-3 rounded-2xl border border-red-900/50 bg-red-950/30 p-4 text-sm text-red-300">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <p>{error}</p>
            </div>
          )}
        </section>

        {historyData && (
          <section className="relative z-20 flex w-full flex-col items-center rounded-[2rem] border border-white/[0.05] bg-white/[0.02] p-8 text-center shadow-2xl backdrop-blur-xl md:p-10">
            <h2 className="mb-6 text-xl font-medium text-white">Who are you looking for?</h2>
            <form onSubmit={handleSearch} className="relative flex w-full max-w-md flex-col gap-4">
              <div className="group relative w-full">
                <Search className="pointer-events-none absolute top-1/2 left-5 z-10 h-5 w-5 -translate-y-1/2 text-neutral-500 transition-colors group-focus-within:text-red-400" />
                <input
                  type="text"
                  placeholder="e.g. Marques Brownlee, VSauce..."
                  value={searchQuery}
                  onChange={handleInputChange}
                  onFocus={() => {
                    if (searchQuery.trim() && filteredSuggestions.length > 0) setShowSuggestions(true);
                  }}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  className="relative z-10 w-full rounded-2xl border border-neutral-800 bg-black/40 py-4 pr-6 pl-14 text-center text-lg text-white placeholder-neutral-600 shadow-inner transition-all focus:border-red-500/50 focus:bg-black/60 focus:outline-none"
                />
                {showSuggestions && filteredSuggestions.length > 0 && (
                  <div className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a0a0a]/95 text-left shadow-2xl backdrop-blur-xl">
                    <ul className="max-h-60 overflow-y-auto py-2">
                      {filteredSuggestions.map((channel) => (
                        <li
                          key={channel}
                          onClick={() => handleSuggestionClick(channel)}
                          className="flex cursor-pointer items-center gap-3 border-b border-white/[0.02] px-6 py-3 text-neutral-300 transition-colors last:border-0 hover:bg-white/[0.05] hover:text-white"
                        >
                          <Youtube className="h-4 w-4 shrink-0 text-red-500/50" />
                          <span className="truncate">{channel}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <button
                type="submit"
                disabled={!searchQuery.trim()}
                className="relative z-10 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-600 to-red-800 px-8 py-4 font-medium text-white shadow-[0_0_20px_rgba(220,38,38,0.2)] transition-all hover:from-red-500 hover:to-red-700 hover:shadow-[0_0_30px_rgba(220,38,38,0.4)] disabled:grayscale disabled:opacity-50 disabled:shadow-none"
              >
                Reveal First Video
                <ChevronRight className="h-5 w-5" />
              </button>
            </form>
          </section>
        )}

        {hasSearched && (
          <section className="w-full">
            {result ? (
              <div className="group relative w-full">
                <div className="absolute -inset-[1px] rounded-[2.5rem] bg-gradient-to-br from-rose-500/50 via-fuchsia-500/30 to-violet-600/50 opacity-50 blur-md transition-opacity duration-500 group-hover:opacity-100" />
                <div className="relative flex flex-col items-center overflow-hidden rounded-[2.5rem] border border-white/[0.08] bg-[#0a0a0a] p-8 text-center shadow-2xl md:p-12">
                  <Youtube className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 text-white/[0.02]" />
                  <div className="relative z-10 mb-6 inline-flex items-center gap-2 rounded-full border border-red-500/20 bg-red-500/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-red-400">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                    Match Found
                  </div>
                  <p className="relative z-10 mb-6 text-sm font-medium uppercase tracking-wider text-neutral-400">
                    Channel: <span className="ml-1 text-white">{result.subtitles?.[0]?.name}</span>
                  </p>
                  {(() => {
                    const videoId = extractVideoId(result.titleUrl, result.title);
                    const watchUrl = videoId
                      ? `https://www.youtube.com/watch?v=${videoId}`
                      : result.titleUrl || '#';
                    if (!videoId) return null;

                    return (
                      <a
                        href={watchUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="group/thumb z-10 mb-8 block aspect-video w-full max-w-sm overflow-hidden rounded-2xl border border-white/[0.1] bg-black shadow-[0_10px_40px_rgba(0,0,0,0.5)]"
                      >
                        <img
                          src={`https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
                          }}
                          alt="Video Thumbnail"
                          className="h-full w-full object-cover opacity-80 transition-all duration-700 group-hover/thumb:scale-105 group-hover/thumb:opacity-100"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 transition-colors duration-500 group-hover/thumb:bg-transparent">
                          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600/90 shadow-[0_0_30px_rgba(220,38,38,0.6)] transition-transform duration-300 group-hover/thumb:scale-110">
                            <Play className="ml-1.5 h-8 w-8 fill-white text-white" />
                          </div>
                        </div>
                      </a>
                    );
                  })()}
                  <div className="relative z-10 mb-8 w-full max-w-lg">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                      Video Title
                    </p>
                    <h3 className="min-h-[3rem] bg-gradient-to-b from-white to-neutral-400 bg-clip-text text-2xl font-black leading-tight text-transparent md:text-3xl">
                      {isLoadingTitle ? (
                        <span className="text-xl font-medium text-neutral-500 opacity-50">
                          Fetching title from YouTube...
                        </span>
                      ) : (
                        liveTitle || cleanTitle(result.title)
                      )}
                    </h3>
                  </div>
                  <div className="relative z-10 flex w-full max-w-md flex-col items-center justify-center gap-4 sm:flex-row">
                    <div className="flex w-full flex-col items-center justify-center gap-1 rounded-2xl border border-white/[0.05] bg-white/[0.03] p-4 backdrop-blur-md">
                      <Calendar className="mb-1 h-5 w-5 text-neutral-500" />
                      <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                        Date Watched
                      </p>
                      <p className="text-sm font-medium text-neutral-200">{formatDate(result.time)}</p>
                    </div>
                    {(() => {
                      const videoId = extractVideoId(result.titleUrl, result.title);
                      const watchUrl = videoId
                        ? `https://www.youtube.com/watch?v=${videoId}`
                        : result.titleUrl || '#';
                      return (
                        <a
                          href={watchUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex w-full flex-col items-center justify-center gap-1 rounded-2xl bg-white p-4 text-black shadow-xl transition-all hover:scale-[1.02] hover:bg-neutral-200 active:scale-[0.98]"
                        >
                          <Play className="mb-1 h-5 w-5 fill-black" />
                          <p className="text-[10px] font-bold uppercase tracking-wider text-black/60">Action</p>
                          <p className="text-sm font-bold">Watch Now</p>
                        </a>
                      );
                    })()}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex w-full flex-col items-center rounded-[2rem] border border-white/[0.05] bg-white/[0.02] p-12 text-center shadow-2xl backdrop-blur-xl">
                <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-white/[0.05] bg-white/[0.02]">
                  <Search className="h-8 w-8 text-neutral-600" />
                </div>
                <h3 className="mb-3 text-2xl font-bold text-neutral-200">No Match Found</h3>
                <p className="max-w-sm text-neutral-500">
                  We couldn't find any videos watched from &quot;{searchQuery}&quot;. Try
                  double-checking the exact spelling of the channel.
                </p>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}