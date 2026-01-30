'use client';

import { useState } from 'react';

export interface VideoFormData {
  product_photo: string;
  dialogue: string;
  how_many_videos: number;
  model: string;
  aspect_ratio: string;
  special_requests: string;
}

interface VideoFormProps {
  onSubmit: (data: VideoFormData) => void;
  isLoading: boolean;
}

export default function VideoForm({ onSubmit, isLoading }: VideoFormProps) {
  const [formData, setFormData] = useState<VideoFormData>({
    product_photo: '',
    dialogue: '',
    how_many_videos: 1,
    model: 'sora-2-image-to-video',
    aspect_ratio: 'vertical',
    special_requests: '',
  });

  const [dialogueError, setDialogueError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validate dialogue length
    if (formData.dialogue.trim().length < 30) {
      setDialogueError('Dialogue must be at least 30 characters. Write a natural sentence like someone would say in a video.');
      return;
    }
    setDialogueError(null);
    onSubmit(formData);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'how_many_videos' ? parseInt(value) || 1 : value,
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Product Photo URL */}
      <div>
        <label htmlFor="product_photo" className="block text-sm font-medium text-gray-200 mb-2">
          Product Photo URL <span className="text-red-400">*</span>
        </label>
        <input
          type="url"
          id="product_photo"
          name="product_photo"
          value={formData.product_photo}
          onChange={handleChange}
          required
          placeholder="https://example.com/product-image.jpg"
          className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
        />
        <p className="mt-1 text-sm text-gray-500">
          Enter a direct URL to your product image
        </p>
      </div>

      {/* Dialogue Script */}
      <div>
        <label htmlFor="dialogue" className="block text-sm font-medium text-gray-200 mb-2">
          Dialogue Script <span className="text-red-400">*</span>
        </label>
        <textarea
          id="dialogue"
          name="dialogue"
          value={formData.dialogue}
          onChange={handleChange}
          required
          rows={4}
          placeholder="So TikTok made me buy this... and it turns out it's actually amazing!"
          className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
        />
        <p className="mt-1 text-sm text-gray-500">
          Write a casual, conversational script for the UGC video (min 30 characters)
        </p>
        {dialogueError && (
          <p className="mt-1 text-sm text-red-400">{dialogueError}</p>
        )}
      </div>

      {/* Grid for smaller inputs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Number of Videos */}
        <div>
          <label htmlFor="how_many_videos" className="block text-sm font-medium text-gray-200 mb-2">
            Number of Videos
          </label>
          <input
            type="number"
            id="how_many_videos"
            name="how_many_videos"
            value={formData.how_many_videos}
            onChange={handleChange}
            min={1}
            max={5}
            className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>

        {/* Video Model */}
        <div>
          <label htmlFor="model" className="block text-sm font-medium text-gray-200 mb-2">
            Video Model
          </label>
          <select
            id="model"
            name="model"
            value={formData.model}
            onChange={handleChange}
            className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          >
            <option value="sora-2-image-to-video">Sora 2 (Image to Video)</option>
            <option value="veo3">Veo 3</option>
            <option value="veo3_fast">Veo 3 Fast</option>
          </select>
        </div>

        {/* Aspect Ratio */}
        <div>
          <label htmlFor="aspect_ratio" className="block text-sm font-medium text-gray-200 mb-2">
            Aspect Ratio
          </label>
          <select
            id="aspect_ratio"
            name="aspect_ratio"
            value={formData.aspect_ratio}
            onChange={handleChange}
            className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          >
            <option value="vertical">Vertical (9:16)</option>
            <option value="horizontal">Horizontal (16:9)</option>
          </select>
        </div>
      </div>

      {/* Special Requests */}
      <div>
        <label htmlFor="special_requests" className="block text-sm font-medium text-gray-200 mb-2">
          Special Requests (Optional)
        </label>
        <textarea
          id="special_requests"
          name="special_requests"
          value={formData.special_requests}
          onChange={handleChange}
          rows={3}
          placeholder="E.g., I want the actor to be in their 20s, casual setting like a living room..."
          className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
        />
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full py-4 px-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-lg hover:from-purple-700 hover:to-pink-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-900 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
      >
        {isLoading ? 'Generating Video...' : 'Generate UGC Video'}
      </button>
    </form>
  );
}
