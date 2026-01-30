export interface VideoGenerationRequest {
  product_photo: string;
  dialogue: string;
  how_many_videos?: number;
  model?: string;
  aspect_ratio?: string;
  special_requests?: string;
  title?: string;
}

export interface VideoGenerationResponse {
  success: boolean;
  video_url?: string;
  title?: string;
  error?: string;
  executionId?: string;
  status?: 'pending' | 'running' | 'success' | 'error';
}

export interface ExecutionStatus {
  status: 'pending' | 'running' | 'success' | 'error';
  video_url?: string;
  title?: string;
  error?: string;
}

// Start video generation - returns immediately with execution ID
export async function triggerVideoGeneration(
  request: VideoGenerationRequest
): Promise<VideoGenerationResponse> {
  const webhookUrl = process.env.N8N_WEBHOOK_URL;
  const apiUrl = process.env.N8N_API_URL;
  const apiKey = process.env.N8N_API_KEY;

  if (!webhookUrl) {
    throw new Error('N8N_WEBHOOK_URL is not configured');
  }

  // Trigger the webhook
  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error(`N8N webhook failed: ${response.statusText}`);
  }

  // N8N doesn't return execution ID in responseMode: "onReceived"
  // So we need to query the API for the most recent execution
  if (!apiUrl || !apiKey) {
    throw new Error('N8N_API_URL or N8N_API_KEY is not configured');
  }

  // Small delay to ensure execution is registered
  await new Promise(resolve => setTimeout(resolve, 500));

  // Get the most recent execution for this workflow
  // N8N statuses: new, running, waiting, success, error, canceled
  const statusFilter = encodeURIComponent('new,running,waiting');
  const execResponse = await fetch(
    `${apiUrl}/executions?workflowId=aRv9tNM4qfKfjDRQ&limit=1&status=${statusFilter}`,
    {
      headers: {
        'X-N8N-API-KEY': apiKey,
        'Accept': 'application/json',
      },
    }
  );

  if (!execResponse.ok) {
    // If status filter fails, just get most recent
    const fallbackResponse = await fetch(
      `${apiUrl}/executions?workflowId=aRv9tNM4qfKfjDRQ&limit=1`,
      {
        headers: {
          'X-N8N-API-KEY': apiKey,
          'Accept': 'application/json',
        },
      }
    );

    if (!fallbackResponse.ok) {
      throw new Error('Failed to get execution ID');
    }

    const fallbackData = await fallbackResponse.json();
    const execId = fallbackData.data?.[0]?.id;

    if (execId) {
      return {
        success: true,
        executionId: execId,
        status: 'running',
      };
    }
    throw new Error('Failed to get execution ID');
  }

  const execData = await execResponse.json();
  const executionId = execData.data?.[0]?.id;

  if (!executionId) {
    // Try getting any recent execution (might already be done or errored)
    const allExecResponse = await fetch(
      `${apiUrl}/executions?workflowId=aRv9tNM4qfKfjDRQ&limit=1`,
      {
        headers: {
          'X-N8N-API-KEY': apiKey,
          'Accept': 'application/json',
        },
      }
    );
    const allExecData = await allExecResponse.json();
    const recentExecId = allExecData.data?.[0]?.id;

    if (!recentExecId) {
      throw new Error('Could not find execution ID');
    }

    return {
      success: true,
      executionId: recentExecId,
      status: 'running',
    };
  }

  return {
    success: true,
    executionId: executionId,
    status: 'running',
  };
}

// Check execution status via N8N API
export async function checkExecutionStatus(executionId: string): Promise<ExecutionStatus> {
  const apiUrl = process.env.N8N_API_URL;
  const apiKey = process.env.N8N_API_KEY;

  if (!apiUrl || !apiKey) {
    throw new Error('N8N_API_URL or N8N_API_KEY is not configured');
  }

  const response = await fetch(`${apiUrl}/executions/${executionId}?includeData=true`, {
    method: 'GET',
    headers: {
      'X-N8N-API-KEY': apiKey,
      'Accept': 'application/json',
    },
  });

  if (!response.ok) {
    if (response.status === 404) {
      return { status: 'pending' };
    }
    throw new Error(`Failed to check execution status: ${response.statusText}`);
  }

  const execution = await response.json();

  // N8N execution statuses: new, running, success, error, waiting
  if (execution.status === 'success' || execution.finished) {
    // Extract video URL from execution data
    const resultData = execution.data?.resultData?.runData;

    // Look for the video URL in the "return video" node output
    let videoUrl: string | undefined;
    let title: string | undefined;

    if (resultData) {
      // Try to find video URL from "return video" node
      const returnVideoNode = resultData['return video'];
      if (returnVideoNode && returnVideoNode[0]?.data?.main?.[0]?.[0]?.json) {
        videoUrl = returnVideoNode[0].data.main[0][0].json.video_result;
      }

      // Try to find title from "Product Prompt AI Agent" node
      const agentNode = resultData['Product Prompt AI Agent'];
      if (agentNode && agentNode[0]?.data?.main?.[0]?.[0]?.json?.output?.global_title) {
        title = agentNode[0].data.main[0][0].json.output.global_title;
      }
    }

    // If not found in expected location, search through all nodes
    if (!videoUrl && resultData) {
      for (const nodeName of Object.keys(resultData)) {
        const nodeData = resultData[nodeName];
        if (nodeData?.[0]?.data?.main?.[0]) {
          for (const item of nodeData[0].data.main[0]) {
            if (item?.json?.video_result) {
              videoUrl = item.json.video_result;
              break;
            }
          }
        }
        if (videoUrl) break;
      }
    }

    if (videoUrl) {
      return {
        status: 'success',
        video_url: videoUrl,
        title: title || 'Your UGC Video',
      };
    }

    // Workflow finished but no video found - check for errors
    return {
      status: 'error',
      error: 'Workflow completed but no video URL was found',
    };
  }

  if (execution.status === 'error') {
    const errorMessage = execution.data?.resultData?.error?.message || 'Video generation failed';
    return {
      status: 'error',
      error: errorMessage,
    };
  }

  // "canceled" can happen when Wait nodes resume - check for newer execution
  if (execution.status === 'canceled') {
    // Look for a more recent execution that might have continued from this one
    const newerExecResponse = await fetch(
      `${apiUrl}/executions?workflowId=aRv9tNM4qfKfjDRQ&limit=5`,
      {
        headers: {
          'X-N8N-API-KEY': apiKey,
          'Accept': 'application/json',
        },
      }
    );

    if (newerExecResponse.ok) {
      const newerData = await newerExecResponse.json();
      const executions = newerData.data || [];

      // Find a running/waiting/success execution newer than this one
      for (const exec of executions) {
        if (exec.id !== executionId) {
          if (exec.status === 'running' || exec.status === 'waiting' || exec.status === 'new') {
            return { status: 'running' };
          }
          if (exec.status === 'success' || exec.finished) {
            // Check this newer execution for video URL
            const fullExecResponse = await fetch(`${apiUrl}/executions/${exec.id}?includeData=true`, {
              headers: { 'X-N8N-API-KEY': apiKey, 'Accept': 'application/json' },
            });
            if (fullExecResponse.ok) {
              const fullExec = await fullExecResponse.json();
              const resultData = fullExec.data?.resultData?.runData;
              if (resultData) {
                const returnVideoNode = resultData['return video'];
                if (returnVideoNode?.[0]?.data?.main?.[0]?.[0]?.json?.video_result) {
                  return {
                    status: 'success',
                    video_url: returnVideoNode[0].data.main[0][0].json.video_result,
                    title: resultData['Product Prompt AI Agent']?.[0]?.data?.main?.[0]?.[0]?.json?.output?.global_title || 'Your UGC Video',
                  };
                }
              }
            }
          }
        }
      }
    }

    // No newer successful execution found, treat as still running
    return { status: 'running' };
  }

  if (execution.status === 'running' || execution.status === 'waiting' || execution.status === 'new') {
    return { status: 'running' };
  }

  return { status: 'running' };
}
