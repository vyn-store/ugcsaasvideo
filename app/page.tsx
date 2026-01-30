'use client';

import { useState, useRef, useCallback } from 'react';
import VideoForm, { VideoFormData } from '@/components/VideoForm';
import LoadingState from '@/components/LoadingState';
import VideoPreview from '@/components/VideoPreview';

type AppState = 'form' | 'loading' | 'success' | 'error';

interface GenerationResult {
  video_url: string;
  title: string;
}

const POLL_INTERVAL = 10000; // 10 seconds
const MAX_POLL_TIME = 600000; // 10 minutes max

export default function Home() {
  const [state, setState] = useState<AppState>('form');
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const pollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pollStartTimeRef = useRef<number>(0);

  const stopPolling = useCallback(() => {
    if (pollTimeoutRef.current) {
      clearTimeout(pollTimeoutRef.current);
      pollTimeoutRef.current = null;
    }
  }, []);

  const pollStatus = useCallback(async (executionId: string) => {
    // Check if we've exceeded max poll time
    if (Date.now() - pollStartTimeRef.current > MAX_POLL_TIME) {
      stopPolling();
      setError('Video generation is taking longer than expected. Please check your N8N dashboard.');
      setState('error');
      return;
    }

    try {
      const response = await fetch(`/api/status/${executionId}`);
      const status = await response.json();

      if (status.status === 'success') {
        stopPolling();
        setResult({
          video_url: status.video_url,
          title: status.title || 'Your UGC Video',
        });
        setState('success');
      } else if (status.status === 'error') {
        stopPolling();
        setError(status.error || 'Video generation failed');
        setState('error');
      } else {
        // Still running - update status message and continue polling
        const elapsedSeconds = Math.round((Date.now() - pollStartTimeRef.current) / 1000);
        setStatusMessage(`Generating video... (${elapsedSeconds}s)`);
        pollTimeoutRef.current = setTimeout(() => pollStatus(executionId), POLL_INTERVAL);
      }
    } catch (err) {
      // On error, continue polling (might be temporary network issue)
      console.error('Poll error:', err);
      pollTimeoutRef.current = setTimeout(() => pollStatus(executionId), POLL_INTERVAL);
    }
  }, [stopPolling]);

  const handleSubmit = async (data: VideoFormData) => {
    setState('loading');
    setError(null);
    setStatusMessage('Starting video generation...');
    stopPolling();

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const json = await response.json();

      if (!response.ok || !json.success) {
        throw new Error(json.error || 'Failed to start video generation');
      }

      // If we got an executionId, start polling
      if (json.executionId) {
        setStatusMessage('Video generation started. This may take 2-5 minutes...');
        pollStartTimeRef.current = Date.now();
        pollTimeoutRef.current = setTimeout(() => pollStatus(json.executionId), POLL_INTERVAL);
      } else if (json.video_url) {
        // Direct response (legacy mode)
        setResult({
          video_url: json.video_url,
          title: json.title || 'Your UGC Video',
        });
        setState('success');
      } else {
        throw new Error('No execution ID or video URL received');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
      setState('error');
    }
  };

  const handleReset = () => {
    setState('form');
    setResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900/20 to-gray-900">
      {/* Header */}
      <header className="border-b border-gray-800">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">UGC Video Creator</h1>
              <p className="text-sm text-gray-400">AI-Powered Product Videos</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-12">
        {state === 'form' && (
          <div className="space-y-8">
            {/* Hero Section */}
            <div className="text-center space-y-4">
              <h2 className="text-4xl font-bold text-white">
                Create UGC Product Videos
              </h2>
              <p className="text-xl text-gray-400 max-w-2xl mx-auto">
                Turn your product photos into authentic, scroll-stopping UGC videos perfect for TikTok, Instagram, and YouTube Shorts.
              </p>
            </div>

            {/* Form Card */}
            <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-8 border border-gray-700/50 shadow-xl">
              <VideoForm onSubmit={handleSubmit} isLoading={false} />
            </div>

            {/* Features */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
              <FeatureCard
                icon={
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                }
                title="AI-Powered"
                description="Uses Sora 2 and other cutting-edge AI models to generate realistic UGC videos"
              />
              <FeatureCard
                icon={
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                }
                title="Quick Generation"
                description="Get your video in just 2-5 minutes, ready to post on any platform"
              />
              <FeatureCard
                icon={
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                }
                title="Authentic Style"
                description="Natural, casual UGC aesthetic that performs well on social media"
              />
            </div>
          </div>
        )}

        {state === 'loading' && (
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-8 border border-gray-700/50 shadow-xl">
            <LoadingState message={statusMessage || 'Generating your UGC video...'} />
          </div>
        )}

        {state === 'success' && result && (
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-8 border border-gray-700/50 shadow-xl">
            <VideoPreview
              videoUrl={result.video_url}
              title={result.title}
              onReset={handleReset}
            />
          </div>
        )}

        {state === 'error' && (
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-8 border border-gray-700/50 shadow-xl">
            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-red-500/20 rounded-full">
                <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-white">Generation Failed</h2>
              <p className="text-gray-400">{error}</p>
              <button
                onClick={handleReset}
                className="mt-4 py-3 px-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-lg hover:from-purple-700 hover:to-pink-700 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all duration-200"
              >
                Try Again
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800 mt-auto">
        <div className="max-w-4xl mx-auto px-4 py-6 text-center text-gray-500 text-sm">
          Powered by N8N + AI Video Generation
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="p-6 bg-gray-800/30 rounded-xl border border-gray-700/30">
      <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center text-purple-400 mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
      <p className="text-gray-400 text-sm">{description}</p>
    </div>
  );
}
