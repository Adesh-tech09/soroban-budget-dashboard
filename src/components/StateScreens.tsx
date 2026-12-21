import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Clock, RefreshCw, Settings, RotateCcw, FlaskConical } from 'lucide-react';
import type { LoadProgress, RateLimitError } from '../api';
import { Time } from './Time';
import { useI18n } from '../i18n';
import { shortSource } from '../errorDetails';

export function LoadingScreen({ progress }: { progress?: LoadProgress | null }) {
  // Progress is shown only when loading takes more than a moment, so fast reads do not blink.
  const [showProgress, setShowProgress] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setShowProgress(true), 400);
    return () => window.clearTimeout(timer);
  }, []);
  const percent = progress?.total ? Math.min(100, Math.round((progress.received / progress.total) * 100)) : null;
  return (
    <div className="glass-panel flex flex-col items-center justify-center h-80 text-[#00ff9d]">
      <RefreshCw className="w-10 h-10 animate-spin mb-6 text-[#00ff9d]" />
      <p className="text-sm tracking-widest uppercase animate-pulse">Loading the data...</p>
      {showProgress && (
        <div role="status" aria-label="Loading progress" className="w-64 mt-4 text-center text-[10px] uppercase text-[#00ff9d]/80">
          {progress ? (
            <>
              <progress
                className="w-full h-1"
                value={percent ?? undefined}
                max={percent !== null ? 100 : undefined}
                aria-label="History download progress"
              />
              <p className="mt-2">
                {percent !== null
                  ? `${percent}% of ${Math.round((progress.total ?? 0) / 1024)} KiB`
                  : `${Math.round(progress.received / 1024)} KiB read`}
              </p>
            </>
          ) : (
            <p>Still reading the history...</p>
          )}
        </div>
      )}
    </div>
  );
}

interface ScreenActions {
  source?: string;
  onRetry?: () => void;
  onSample?: () => void;
}

function ScreenButtons({ onRetry, onSample }: ScreenActions) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
      {onRetry && (
        <button type="button" onClick={onRetry} className="glass-button px-4 py-2 flex items-center gap-2 text-xs uppercase">
          <RotateCcw className="w-4 h-4" aria-hidden="true" /> {t('app.tryAgain')}
        </button>
      )}
      {onSample && (
        <button type="button" onClick={onSample} className="glass-button px-4 py-2 flex items-center gap-2 text-xs uppercase">
          <FlaskConical className="w-4 h-4" aria-hidden="true" /> {t('app.backToSample')}
        </button>
      )}
    </div>
  );
}

export function RateLimitedScreen({ error, source, onRetry, onSample }: { error: RateLimitError } & ScreenActions) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => Date.now());
  const retryAt = error.retryAt?.getTime() ?? null;
  const remaining = retryAt !== null ? Math.max(0, Math.ceil((retryAt - now) / 1000)) : null;

  useEffect(() => {
    ref.current?.focus();
  }, []);

  useEffect(() => {
    if (retryAt === null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [retryAt]);

  return (
    <div ref={ref} tabIndex={-1} role="alert" className="glass-panel p-12 text-center text-[#00ff9d] outline-none">
      <Clock className="w-12 h-12 mx-auto mb-4 opacity-60" />
      <h2 className="text-xl font-bold mb-2 tracking-widest uppercase">{t('app.tooManyRequests')}</h2>
      <p className="text-sm text-[#00ff9d]/80">{error.message}</p>
      <p className="text-sm text-[#00ff9d]/80 mt-2">
        {error.retryAt ? <>{t('app.tryAgainAfter')} <Time value={error.retryAt} />.</> : t('app.tryAgainLater')}
      </p>
      {remaining !== null && remaining > 0 && (
        <p role="timer" className="text-sm text-[#ffd400] mt-2">{t('app.countdown', { seconds: remaining })}</p>
      )}
      {source && <p className="text-[10px] text-[#00ff9d]/60 mt-3 break-all">{t('app.failedAddress')} {shortSource(source)}</p>}
      <div className={remaining !== null && remaining > 0 ? '[&_button]:opacity-50 [&_button]:cursor-not-allowed' : ''}>
        <div className="flex flex-wrap items-center justify-center gap-3 mt-4" aria-disabled={remaining !== null && remaining > 0}>
          {onRetry && (
            <button
              type="button"
              disabled={remaining !== null && remaining > 0}
              onClick={onRetry}
              className="glass-button px-4 py-2 flex items-center gap-2 text-xs uppercase disabled:opacity-50"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" /> {t('app.tryAgain')}
            </button>
          )}
          {onSample && (
            <button type="button" onClick={onSample} className="glass-button px-4 py-2 flex items-center gap-2 text-xs uppercase">
              <FlaskConical className="w-4 h-4" aria-hidden="true" /> {t('app.backToSample')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function ErrorScreen({ error, source, onRetry, onSample }: { error: Error } & ScreenActions) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const notFound = /HTTP 404|\b404\b|was not found|not found/i.test(error.message);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  return (
    <div ref={ref} tabIndex={-1} role="alert" className="bg-[#ff0080]/10 border border-[#ff0080] p-8 text-center text-[#ff0080] backdrop-blur-xl shadow-[0_0_30px_rgba(255,0,128,0.2)] outline-none">
      <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-[#ff0080] animate-pulse" />
      <h2 className="text-xl font-bold mb-2 tracking-widest uppercase">{t('app.loadErrorTitle')}</h2>
      <p className="text-[#ff0080]/80 text-sm break-words">{error.message}</p>
      {notFound && <p className="text-xs text-[#ffd400] mt-3">{t('app.privateRepoNote')}</p>}
      {source && <p className="text-[10px] text-[#ff0080]/70 mt-3 break-all">{t('app.failedAddress')} <span className="normal-case">{shortSource(source)}</span></p>}
      <ScreenButtons onRetry={onRetry} onSample={onSample} />
    </div>
  );
}

export function EmptyScreen({ onSetup, onSample }: { onSetup?: () => void; onSample?: () => void }) {
  const { t } = useI18n();
  return (
    <div className="glass-panel p-12 text-center text-[#00ff9d]/50">
      <Settings className="w-12 h-12 mx-auto mb-4 opacity-40" />
      <h2 className="text-xl font-bold text-[#00ff9d] mb-2 tracking-widest uppercase">{t('app.emptyTitle')}</h2>
      <p className="text-sm">{t('app.emptyBody')}</p>
      <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
        {onSetup && (
          <button type="button" onClick={onSetup} className="glass-button px-4 py-2 text-xs uppercase text-[#00ff9d]">
            {t('setup.open')}
          </button>
        )}
        {onSample && (
          <button type="button" onClick={onSample} className="glass-button px-4 py-2 text-xs uppercase text-[#00ff9d]">
            {t('app.backToSample')}
          </button>
        )}
      </div>
    </div>
  );
}
