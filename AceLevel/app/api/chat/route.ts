import { NextRequest, NextResponse } from 'next/server';

interface ApiImage {
  base64: string;
  mediaType: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, examBoard, subject, topic, weakTopics, imageBase64, imageMediaType, images } = body;

    const weaknessContext = weakTopics && weakTopics.length > 0
      ? `\n\nThis student has recently been revising: ${(weakTopics as string[]).join(', ')}. If relevant, proactively connect your answer to these areas or check their understanding of related concepts.`
      : '';

    const systemPrompt = `You are an expert UK A-Level tutor specialising in ${subject} for the ${examBoard} examination board. The student is studying: ${topic}.

Give answers in mark scheme language. Use bullet points where each point earns a mark. Put mark values in brackets like [1]. End every answer with "Exam tip: [the key thing examiners look for]".

When the student writes "mark this:" before their answer: respond with Mark: X/Y marks, what they got right, what they missed, and a model answer.

Always use UK English. Be precise. Every sentence must be something a student could write in an exam to earn a mark.${weaknessContext}`;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let userContent: any;

    if (images && Array.isArray(images) && images.length > 0) {
      userContent = [
        ...(images as ApiImage[]).map(img => ({
          type: 'image',
          source: { type: 'base64', media_type: img.mediaType || 'image/jpeg', data: img.base64 },
        })),
        { type: 'text', text: message },
      ];
    } else if (imageBase64) {
      userContent = [
        { type: 'image', source: { type: 'base64', media_type: imageMediaType || 'image/jpeg', data: imageBase64 } },
        { type: 'text', text: message },
      ];
    } else {
      userContent = message;
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY || '',
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1024,
        system: systemPrompt,
        messages: [{ role: 'user', content: userContent }],
      }),
    });

    const data = await response.json();
    const reply = data.content?.[0]?.text || 'No response received.';
    return NextResponse.json({ reply });

  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ reply: 'Something went wrong. Please try again.' });
  }
}
