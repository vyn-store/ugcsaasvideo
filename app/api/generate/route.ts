import { NextRequest, NextResponse } from 'next/server';
import { triggerVideoGeneration, VideoGenerationRequest } from '@/lib/n8n';

export async function POST(request: NextRequest) {
  try {
    const body: VideoGenerationRequest = await request.json();

    // Validate required fields
    if (!body.product_photo) {
      return NextResponse.json(
        { error: 'Product photo URL is required' },
        { status: 400 }
      );
    }

    if (!body.dialogue) {
      return NextResponse.json(
        { error: 'Dialogue script is required' },
        { status: 400 }
      );
    }

    // Trigger video generation via N8N webhook
    const result = await triggerVideoGeneration({
      product_photo: body.product_photo,
      dialogue: body.dialogue,
      how_many_videos: body.how_many_videos || 1,
      model: body.model || 'sora-2-image-to-video',
      aspect_ratio: body.aspect_ratio || 'vertical',
      special_requests: body.special_requests || '',
      title: body.title,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Video generation error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate video'
      },
      { status: 500 }
    );
  }
}
