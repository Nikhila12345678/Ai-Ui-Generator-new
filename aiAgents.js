const Groq = require("groq-sdk");
const {getComponentSchema, validateComponents} = require("./componentRegistry");

const client = new Groq({
    apiKey: process.env.GROQ_API_KEY,
});

//Agent1 (planner)
async function plannerAgent(userMessage,previousPlan,previousCode){
    const componentSchema = getComponentSchema();
    const prompt = `You are a UI Planner. Analyze the user's request and create a structured plan.

AVAILABLE COMPONENTS:
${componentSchema}

USER REQUEST: "${userMessage}"

${previousPlan ? `PREVIOUS PLAN: ${JSON.stringify(previousPlan, null, 2)}` : ''}
${previousCode ? `EXISTING CODE: The user already has a UI. Modify it, don't start from scratch.` : ''}

RULES:
1. If previous plan exists and user wants to MODIFY (add/change/remove), update the existing plan
2. If starting fresh, create a new plan
3. Only include components the user explicitly needs
4. Choose appropriate layout (centered, grid, flex, fullpage)
5. Be minimal - don't add unnecessary components

Return ONLY valid JSON (no markdown, no explanation):
{
  "intent": "what the user wants (1 sentence)",
  "layout": "centered|grid|flex|fullpage",
  "components": [
    {
      "type": "Button",
      "props": {
        "label": "Click Me",
        "variant": "primary"
      },
      "id": "btn1"
    }
  ],
  "isModification": ${previousCode ? 'true' : 'false'}
}`;


  const completion = await client.chat.completions.create({
    model: "llama-3.1-8b-instant",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
  });

  const raw = completion.choices[0].message.content.trim();
  console.log("📋 PLANNER OUTPUT:", raw);

  // Clean up markdown if present
  let cleaned = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  
  const plan = JSON.parse(cleaned);
  
  // Validate components
  const componentTypes = plan.components.map(c => c.type);
  validateComponents(componentTypes);
  
  return plan;
}

//Agent 2(generator)

async function generatorAgent(plan, previousCode = null) {
  const isModification = plan.isModification && previousCode;
  
  const prompt = `You are a React Code Generator. Generate working React code from this plan.

PLAN:
${JSON.stringify(plan, null, 2)}

${previousCode ? `EXISTING CODE TO MODIFY:\n${previousCode}\n\nIMPORTANT: Modify this code, don't rewrite everything!` : ''}

RULES:
1. Use ONLY these imports: import { Button, Card, Input, Modal } from './components'
2. Create a functional component called GeneratedUI
3. Use React.useState for any state
4. ${isModification ? 'MODIFY the existing code, keep what works' : 'Create new code'}
5. Apply the layout: ${plan.layout}
6. NO inline styles except for layout (flex, grid positioning)
7. Include all components from the plan with correct props

LAYOUT PATTERNS:
- centered: <div style={{display:'flex',justifyContent:'center',alignItems:'center',minHeight:'100vh'}}><Card>...</Card></div>
- grid: <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(300px,1fr))',gap:'20px',padding:'20px'}}>...</div>
- flex: <div style={{display:'flex',gap:'20px',padding:'20px'}}>...</div>
- fullpage: <div style={{height:'100vh',display:'flex',flexDirection:'column'}}>...</div>

Return ONLY the complete React component code (no markdown, no explanation).`;

  const completion = await client.chat.completions.create({
    model: "llama-3.1-8b-instant",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.2,
    max_tokens: 1500,
  });

  let code = completion.choices[0].message.content.trim();
  console.log("⚙️ GENERATOR RAW OUTPUT:", code.substring(0, 200) + "...");

  // Clean up markdown code blocks
  code = code.replace(/```jsx\n?/g, '').replace(/```javascript\n?/g, '').replace(/```\n?/g, '').trim();
  
  // Ensure it starts with import
  if (!code.includes('import')) {
    code = `import React from 'react';\nimport { Button, Card, Input, Modal } from './components';\n\n${code}`;
  }
  
  // Ensure it exports default
  if (!code.includes('export default')) {
    code += '\n\nexport default GeneratedUI;';
  }
  
  return code;
}

//explainer(agent 3)

async function explainerAgent(plan, code) {
  const prompt = `You are a UI Explainer. Explain the decisions made in building this UI.

PLAN:
${JSON.stringify(plan, null, 2)}

CODE GENERATED:
${code.substring(0, 500)}...

Explain in 2-3 clear sentences:
1. What UI was created
2. Which components were used and why
3. What layout pattern was applied

Be concise and user-friendly. Return plain text (no markdown).`;

  const completion = await client.chat.completions.create({
    model: "llama-3.1-8b-instant",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.4,
    max_tokens: 200,
  });

  const explanation = completion.choices[0].message.content.trim();
  console.log(" EXPLAINER OUTPUT:", explanation);
  
  return explanation;
}

async function runAgents(userMessage, previousPlan = null, previousCode = null) {
  console.log("\n Starting 3-Agent Pipeline...\n");
  
  // Step 1: Plan
  console.log("Step 1/3: Planning...");
  const plan = await plannerAgent(userMessage, previousPlan, previousCode);
  
  // Step 2: Generate
  console.log("Step 2/3: Generating code...");
  const code = await generatorAgent(plan, previousCode);
  
  // Step 3: Explain
  console.log("Step 3/3: Creating explanation...");
  const explanation = await explainerAgent(plan, code);
  
  console.log("\nPipeline complete!\n");
  
  return {
    plan,
    code,
    explanation,
  };
}

module.exports = {
  runAgents,
  plannerAgent,
  generatorAgent,
  explainerAgent,
};
