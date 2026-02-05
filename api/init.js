import { setFaqs, getFaqs } from './_db.js';

// Initial FAQ data
const initialFaqs = {
  "metadata": {
    "totalFAQs": 21,
    "topics": ["New Entrants", "Existing Telco Competition", "B2B vs. B2C", "Personalization Value", "Tech Depth", "GTM/Traction", "AI Automation", "Future Proof", "AI Reasoning", "AI Value Proposition", "AI Vision"]
  },
  "faqs": [
    {
      "id": 3,
      "topic": "New Entrants",
      "question": "How do you defend against new entrants replicating what you've built?",
      "answerPoints": "You need both deep telco and AI expertise\nOur expertise combination as a team is rare\nCompetitive moat of MNO, 3rd party deals/integrations",
      "status": "reviewed",
      "userDecision": "keep",
      "userNotes": "",
      "modifiedAnswer": null
    },
    {
      "id": 4,
      "topic": "New Entrants",
      "question": "Why can't telcos launch a new agentic AI business unit targeting your individual brands?",
      "answerPoints": "",
      "status": "reviewed",
      "userDecision": "keep",
      "userNotes": "",
      "modifiedAnswer": null
    },
    {
      "id": 5,
      "topic": "Existing Telco Competition",
      "question": "MNOs still control most of the US market despite there being many differentiated MVNOs already, why would that change?",
      "answerPoints": "AI has finally made personalization at scale possible\nMNO legacy teams and systems slow to adapt",
      "status": "reviewed",
      "userDecision": "keep",
      "userNotes": "",
      "modifiedAnswer": null
    },
    {
      "id": 6,
      "topic": "B2B vs. B2C",
      "question": "Wouldn't it make more sense to be a telco SaaS and serve 3rd party companies who already have customers?",
      "answerPoints": "Tremendous value in owning the end customer\nB2C much more agile to launch and scale\nOne has to control entire CX and product stack to do this correctly",
      "status": "reviewed",
      "userDecision": "keep",
      "userNotes": "",
      "modifiedAnswer": null
    },
    {
      "id": 7,
      "topic": "Personalization Value",
      "question": "MVNOs are discount service plays, what examples do you have of new digital telcos that become premium brands with telco consumers?",
      "answerPoints": "NEED to find if any\nPremiumization has been tough historically since high level of personalization wasn't possible",
      "status": "reviewed",
      "userDecision": "keep",
      "userNotes": "",
      "modifiedAnswer": null
    },
    {
      "id": 8,
      "topic": "Tech Depth",
      "question": "Aren't you just a relatively thin operations layer running on commodity LLMs? Aren't you easy to replicate?",
      "answerPoints": "Not at all. Development required both deep telco knowledge + AI experience\nOnly with both could a competitor compete.",
      "status": "reviewed",
      "userDecision": "keep",
      "userNotes": "",
      "modifiedAnswer": null
    },
    {
      "id": 11,
      "topic": "Personalization Value",
      "question": "Do you have examples of lower churn than trad telcos for focused digital telco brands already in the market?",
      "answerPoints": "",
      "status": "reviewed",
      "userDecision": "keep",
      "userNotes": "",
      "modifiedAnswer": null
    },
    {
      "id": 14,
      "topic": "New Entrants",
      "question": "Aren't eSIMs and new telco connection options (new digital telcos, AI telcos, satellite) going to make churn higher for the entire industry?",
      "answerPoints": "",
      "status": "reviewed",
      "userDecision": "keep",
      "userNotes": "",
      "modifiedAnswer": null
    },
    {
      "id": 20,
      "topic": "Existing Telco Competition",
      "question": "Your MNO partners (like AT&T) still hold the spectrum and the network. How do you avoid becoming completely dependent on their goodwill and contract terms?",
      "answerPoints": "",
      "status": "reviewed",
      "userDecision": "keep",
      "userNotes": "",
      "modifiedAnswer": null
    },
    {
      "id": 25,
      "topic": "GTM/Traction",
      "question": "Where are you with sign ups/live traction?",
      "answerPoints": "Launch personas like uber\nFirst persona 10,000+ signups @ 1/8th CAC",
      "status": "reviewed",
      "userDecision": "keep",
      "userNotes": "",
      "modifiedAnswer": null
    },
    {
      "id": 27,
      "topic": "AI Automation",
      "question": "Have US MNOs targeted personalization before?",
      "answerPoints": "They struggle due to high cost\nThey're willing to acquire upcoming telcos for $1bn+",
      "status": "reviewed",
      "userDecision": "keep",
      "userNotes": "",
      "modifiedAnswer": null
    },
    {
      "id": 28,
      "topic": "Future Proof",
      "question": "How does SpaceX, other connection tech plug into us?",
      "answerPoints": "We own the customer, most critical layer",
      "status": "reviewed",
      "userDecision": "keep",
      "userNotes": "",
      "modifiedAnswer": null
    },
    {
      "id": 162,
      "topic": "AI Reasoning",
      "question": "How do Gather's AI systems tackle complex reasoning problems? Can you give a concrete example?",
      "answerPoints": "",
      "status": "reviewed",
      "recommendation": "NEEDS ATTENTION: Create compelling answer based on Company Vision",
      "userDecision": "keep",
      "userNotes": "FROM INVESTOR CALL: DST Global (Saurabh Gupta)",
      "modifiedAnswer": null,
      "isNew": true,
      "suggestedAnswer": "Gather's AI systems tackle complex reasoning by maintaining full operational context across all functions simultaneously, eliminating the coordination bottlenecks that plague traditional telcos. For example, when designing a new product, our system doesn't route requests through separate teams—it activates AI research agents with deep telecom-specific context to simultaneously analyze customer needs, network capabilities, partner economics, pricing comparisons, and compliance requirements, then generates every component needed (pricing rules, marketing copy, support scripts, fraud parameters) as a single coordinated output in hours rather than months."
    },
    {
      "id": 163,
      "topic": "AI Value Proposition",
      "question": "How does AI add value directly to end consumers and increase ARPU, beyond just reducing G&A and CAC costs?",
      "answerPoints": "",
      "status": "reviewed",
      "recommendation": "NEEDS ATTENTION: Create compelling answer based on Company Vision",
      "userDecision": "keep",
      "userNotes": "FROM INVESTOR CALL: DST Global (Saurabh Gupta)",
      "modifiedAnswer": null,
      "isNew": true,
      "suggestedAnswer": "AI enables Gather to deliver programmable connectivity that adapts to each customer's specific context and needs in real-time—capabilities that traditional telcos cannot structurally provide. For example, a parent's child automatically receives protected network routing when leaving safe zones, seniors get AI-powered fraud call blocking with integrated health monitoring, and sports fans unlock high-bandwidth stadium access during games. This personalization creates measurable willingness to pay premiums, with Gather achieving +50% ARPU versus baseline through identity-native positioning."
    },
    {
      "id": 164,
      "topic": "AI Vision",
      "question": "What is Gather's big AI vision and how does it become a massive game changer for connectivity?",
      "answerPoints": "",
      "status": "reviewed",
      "recommendation": "NEEDS ATTENTION: Create compelling answer based on Company Vision",
      "userDecision": "keep",
      "userNotes": "FROM INVESTOR CALL: DST Global (Saurabh Gupta)",
      "modifiedAnswer": null,
      "isNew": true,
      "suggestedAnswer": "Gather's AI vision is to rebuild telecom as an intelligence and coordination problem, not a network problem—using a single AI brain to autonomously manage everything from pricing and support to billing and network operations. This unlocks capabilities traditional telcos structurally cannot deliver: moment-level programmable connectivity that adapts in real-time to user context, and native support for the coming wave of machine subscribers (robots, autonomous vehicles, AI agents) that will drive connectivity demand an order of magnitude beyond human usage."
    }
  ]
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'POST') {
      // Initialize/reset with default data
      await setFaqs(initialFaqs);
      return res.status(200).json({
        message: 'Database initialized with FAQ data',
        count: initialFaqs.faqs.length
      });
    }

    if (req.method === 'GET') {
      // Check current state
      const data = await getFaqs();
      return res.status(200).json({
        initialized: data.faqs && data.faqs.length > 0,
        count: data.faqs ? data.faqs.length : 0
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
