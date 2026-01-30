'use client';

interface VideoPreviewProps {
  videoUrl: string;
  title?: string;
  onReset: () => void;
}

export default function VideoPreview({ videoUrl, title, onReset }: VideoPreviewProps) {
  const handleDownload = async () => {
    try {
      const response = await fetch(videoUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ugc-video-${Date.now()}.mp4`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      // Fallback: open in new tab
      window.open(videoUrl, '_blank');
    }
  };

  return (
    <div className="space-y-6">
      {/* Success Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-green-500/20 rounded-full mb-4">
          <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-white">Video Generated!</h2>
        {title && <p className="text-gray-400">{title}</p>}
      </div>

      {/* Video Player */}
      <div className="relative rounded-xl overflow-hidden bg-black shadow-2xl">
        <video
          src={videoUrl}
          controls
          autoPlay
          loop
          className="w-full max-h-[500px] object-contain"
        >
          Your browser does not support the video tag.
        </video>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-4">
        <button
          onClick={handleDownload}
          className="flex-1 py-3 px-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-lg hover:from-purple-700 hover:to-pink-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-900 transition-all duration-200 flex items-center justify-center space-x-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          <span>Download Video</span>
        </button>

        <button
          onClick={onReset}
          className="flex-1 py-3 px-6 bg-gray-700 text-white font-semibold rounded-lg hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 focus:ring-offset-gray-900 transition-all duration-200 flex items-center justify-center space-x-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span>Create Another Video</span>
        </button>
      </div>

      {/* Video URL */}
      <div className="p-4 bg-gray-800 rounded-lg">
        <p className="text-sm text-gray-400 mb-2">Video URL:</p>
        <div className="flex items-center space-x-2">
          <input
            type="text"
            value={videoUrl}
            readOnly
            className="flex-1 px-3 py-2 bg-gray-900 border border-gray-700 rounded text-gray-300 text-sm"
          />
          <button
            onClick={() => navigator.clipboard.writeText(videoUrl)}
            className="px-3 py-2 bg-gray-700 text-white rounded hover:bg-gray-600 transition-colors"
          >
            Copy
          </button>
        </div>
      </div>
    </div>
  );
}
