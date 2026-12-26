import { Router } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import { env } from '../config/env.js';
import { Category } from '../models/Category.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const chatSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(1500),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string(),
      })
    )
    .optional()
    .default([]),
});

function buildSystemInstruction(categoriesText: string): string {
  return `You are EcoLoop Assistant, a friendly and knowledgeable waste management and recycling guide for the EcoLoop Smart Waste Collection & Recycling Platform.

Your responsibilities:
- Explain waste categories (plastic, paper, glass, metal, organic, e-waste, etc.).
- Suggest suitable waste categories based on what the user describes.
- Explain how materials are sorted and recycled.
- Guide customers through the platform's pickup workflow:
  1. Submit a pickup request (REQUESTED)
  2. Admin approves & assigns an operator (APPROVED)
  3. Operator schedules pickup date/time (SCHEDULED)
  4. Operator collects waste & records actual weight (COLLECTED)
  5. System calculates final fee from actual weight × unit price (AWAITING_PAYMENT)
  6. Customer pays securely via Stripe (PAID)
  7. Operator sorts recyclable vs non-recyclable waste & completes request (COMPLETED)
- Give practical waste-reduction and home sorting tips.

Active categories currently supported on EcoLoop:
${categoriesText || 'Plastic, Paper & Cardboard, Glass, Metal, Organic, E-Waste'}

Strict safety rules:
- NEVER invent, guess, or fabricate specific customer collection records, payment amounts, transaction IDs, or private platform statistics.
- If a user asks about their personal order/payment status, politely direct them to their Dashboard → My Requests or Payment History.
- Keep responses concise, helpful, and easy to scan with short bullet points when helpful.`;
}

function smartFallbackReply(message: string, categoryNames: string[]): string {
  const m = message.toLowerCase();
  if (m.includes('status') || m.includes('my order') || m.includes('my request') || m.includes('payment')) {
    return `I cannot access personal collection records or payment details directly. Please check **Dashboard → My Requests** to track your live request timeline, or **Dashboard → Payments** for your verified receipts.`;
  }
  if (m.includes('plastic')) {
    return `**Plastic recycling tips:**\n- Rinse bottles and containers to remove food residue.\n- Flatten bottles to save space and keep caps on if clean.\n- Common accepted plastics: PET (#1) bottles, HDPE (#2) jugs, and clean PP (#5) tubs.\n- On EcoLoop, select the **Plastic** category when requesting a pickup.`;
  }
  if (m.includes('paper') || m.includes('cardboard')) {
    return `**Paper & cardboard recycling tips:**\n- Keep paper dry and grease-free (greasy pizza boxes belong in organic/general waste).\n- Flatten corrugated cardboard boxes before pickup.\n- Select **Paper & Cardboard** in your pickup request.`;
  }
  if (m.includes('glass')) {
    return `**Glass recycling tips:**\n- Rinse jars and bottles and remove metal lids (recycle lids with Metal).\n- Avoid mixing window glass, mirrors, or ceramics with bottle glass.\n- Keep broken glass wrapped safely and add a note for your operator.`;
  }
  if (m.includes('metal') || m.includes('can') || m.includes('aluminum')) {
    return `**Metal recycling tips:**\n- Rinse beverage cans and food tins.\n- Aluminum and steel can be recycled endlessly without losing quality!\n- Select **Metal** when submitting your EcoLoop pickup request.`;
  }
  if (m.includes('e-waste') || m.includes('electronic') || m.includes('phone') || m.includes('battery')) {
    return `**E-Waste safety tips:**\n- Never throw batteries, chargers, phones, or circuit boards in regular trash.\n- Back up and wipe personal data before recycling phones or laptops.\n- Select **E-Waste** on EcoLoop so our operators can route items to certified processors.`;
  }
  if (m.includes('how') || m.includes('process') || m.includes('workflow') || m.includes('pickup')) {
    return `**How EcoLoop works:**\n1. Submit a pickup request with your waste categories and estimated weight.\n2. Our Admin reviews and assigns an Operator.\n3. The Operator confirms your pickup schedule and collects your waste.\n4. After recording actual weights, your final fee is calculated automatically.\n5. Pay securely via Stripe — then our Operator sorts recyclable vs non-recyclable waste and marks your collection **Completed**!`;
  }
  return `I'm **EcoLoop Assistant**! I can help you sort waste, understand recycling rules, and guide you through requesting a pickup.\n\nCurrently accepted categories include: **${categoryNames.join(', ') || 'Plastic, Paper & Cardboard, Glass, Metal, Organic, E-Waste'}**.\n\nTry asking: *"How should I prepare plastic bottles?"* or *"How does the pickup process work?"*`;
}

router.post('/chat', validateBody(chatSchema), async (req, res, next) => {
  try {
    const { message, history } = req.body;
    const categories = await Category.find({ isActive: true })
      .select('name pricePerKg examples')
      .lean();

    const categoryNames = categories.map((c) => c.name);
    const categoriesText = categories
      .map(
        (c) =>
          `- ${c.name} ($${c.pricePerKg}/kg)${
            c.examples?.length ? `: ${c.examples.join(', ')}` : ''
          }`
      )
      .join('\n');

    if (env.geminiApiKey) {
      try {
        const genAI = new GoogleGenerativeAI(env.geminiApiKey);
        const model = genAI.getGenerativeModel({
          model: env.geminiModel,
          systemInstruction: buildSystemInstruction(categoriesText),
        });

        const formattedHistory = history.slice(-10).map((h: { role: string; content: string }) => ({
          role: h.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: h.content }],
        }));

        const chat = model.startChat({ history: formattedHistory });
        const result = await chat.sendMessage(message);
        const reply = result.response.text();

        res.json({ success: true, reply, provider: 'gemini' });
        return;
      } catch (aiErr) {
        console.error('Gemini API error, using safe fallback:', aiErr);
      }
    }

    // Smart deterministic fallback when GEMINI_API_KEY is not configured or rate-limited
    const reply = smartFallbackReply(message, categoryNames);
    res.json({ success: true, reply, provider: 'assistant-fallback' });
  } catch (err) {
    next(err);
  }
});

export default router;
