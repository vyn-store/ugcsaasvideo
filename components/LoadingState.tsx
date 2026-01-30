'use client';

interface LoadingStateProps {
  message?: string;
}

export default function LoadingState({ message = 'Generating your UGC video...' }: LoadingStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 space-y-6">
      {/* Animated spinner */}
      <div className="relative">
        <div className="w-20 h-20 border-4 border-purple-200 border-opacity-20 rounded-full"></div>
        <div className="absolute top-0 left-0 w-20 h-20 border-4 border-transparent border-t-purple-500 rounded-full animate-spin"></div>
        <div className="absolute top-2 left-2 w-16 h-16 border-4 border-transparent border-t-pink-500 rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
      </div>

      {/* Message */}
      <div className="text-center space-y-2">
        <p className="text-xl font-semibold text-white">{message}</p>
        <p className="text-gray-400 text-sm max-w-md">
          This usually takes 2-5 minutes. The AI is analyzing your product, generating prompts, creating images, and producing your video.
        </p>
      </div>

      {/* Progress steps */}
      <div className="flex flex-col space-y-3 text-sm text-gray-400 mt-4">
        <Step label="Analyzing product image" />
        <Step label="Generating AI prompts" />
        <Step label="Creating product visuals" />
        <Step label="Producing UGC video" />
      </div>
    </div>
  );
}

function Step({ label }: { label: string }) {
  return (
    <div className="flex items-center space-x-3">
      <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
      <span>{label}</span>
    </div>
  );
}
