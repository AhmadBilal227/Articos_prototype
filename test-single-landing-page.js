const fs = require('fs');

// Get test case from command line argument
const testCaseIndex = parseInt(process.argv[2] || '0');

// Test cases based on real research from 2025 data
const TEST_CASES = [
  {
    name: 'Stripe (Payment Processing)',
    url: 'stripe.com',
    expectedKeyPersonas: [
      'Startup Founder', // Decision maker for payment solution
      'E-commerce Developer', // Implements payment integrations
      'CFO', // Evaluates transaction costs (Finance Director also acceptable)
      'SaaS', // SaaS companies are major users
      'DevOps Engineer', // Infrastructure and security
      'Platform Owner', // Marketplace/platform owners
      'Mobile Developer', // Mobile app payments
      'Small Business' // 71% of users are small businesses
    ],
    context: '71% small businesses, 87.55% e-commerce segment, used by Amazon, Google, Lyft'
  },
  {
    name: 'Notion (Productivity Tool)',
    url: 'notion.so',
    expectedKeyPersonas: [
      'Product Manager', // Project management
      'Team Lead', // Team coordination
      'Knowledge Worker', // Personal productivity
      'Student', // Major user segment (17-35 age range)
      'Content Creator', // Content planning
      'Enterprise', // 50% of Fortune 500 use Notion
      'Creative Professional', // Design documentation
      'Startup' // Startup operations and wiki
    ],
    context: '100M+ users, 4M paying customers, used by Fortune 500 companies'
  },
  {
    name: 'Webflow (No-Code Builder)',
    url: 'webflow.com',
    expectedKeyPersonas: [
      'Freelance Web Designer', // Primary persona per cofounder
      'Digital Agency', // Agency owners/teams
      'Marketing Manager', // Marketing site creation
      'Small Business', // DIY website creation
      'UX Designer', // UI/UX designers
      'SEO Professional', // Marketing/SEO services
      'Content Manager', // CMS users
      'Enterprise' // Large companies with in-house teams
    ],
    context: 'Primary: freelance web designers, Secondary: agencies, marketers, businesses'
  },
  {
    name: 'Salesforce (Enterprise CRM)',
    url: 'salesforce.com',
    expectedKeyPersonas: [
      'Sales Manager', // Core sales persona
      'Customer Success Manager', // Service cloud user
      'Marketing Manager', // Marketing cloud user
      'IT Administrator', // System configuration
      'VP Sales', // Executive decision maker
      'Business Analyst', // Process optimization
      'Developer', // Platform customization
      'Enterprise Executive' // Large enterprise focus
    ],
    context: 'Mainly large enterprises (1000+ employees), tech-savvy professionals, aspirers/succeeders'
  },
  {
    name: 'Figma (Design Tool)',
    url: 'figma.com',
    expectedKeyPersonas: [
      'UI/UX Designer', // 75% consider it primary tool
      'Product Designer', // Core user base
      'Design Team Lead', // Team collaboration
      'Product Manager', // Cross-functional user
      'Developer', // Handoff and collaboration
      'Design Agency', // Agency teams
      'Freelance Designer', // Individual users
      'Enterprise Design' // 95% of Fortune 500
    ],
    context: '13M active users, 65% under 35, used by Microsoft, Twitter, Dropbox'
  }
];

async function testLandingPage(testCase) {
  console.log(`\n${'='.repeat(80)}`);
  console.log(`🧪 Testing: ${testCase.name}`);
  console.log(`📍 URL: ${testCase.url}`);
  console.log(`${'='.repeat(80)}\n`);
  
  try {
    // First, send initial message
    const initResponse = await fetch('http://localhost:3000/api/chat/agentic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'I want to test a landing page',
        sessionId: null,
        state: null
      })
    });
    
    const initData = await initResponse.json();
    console.log('📝 Initial response:', initData.response);
    
    // Then send the URL
    const urlResponse = await fetch('http://localhost:3000/api/chat/agentic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: testCase.url,
        sessionId: initData.state?.sessionId || `test-${Date.now()}`,
        state: initData.state
      })
    });
    
    const result = await urlResponse.json();
    
    if (result.personas && result.personas.length > 0) {
      console.log(`\n✅ Generated ${result.personas.length} personas:\n`);
      
      const evaluation = {
        testCase: testCase.name,
        url: testCase.url,
        personaCount: result.personas.length,
        personas: result.personas.map(p => ({
          role: p.role,
          preSelected: p.preSelected,
          relevance: p.relevance
        })),
        scores: evaluatePersonas(result.personas, testCase),
        timestamp: new Date().toISOString()
      };
      
      // Display personas
      result.personas.forEach((persona, idx) => {
        console.log(`${idx + 1}. ${persona.role}${persona.preSelected ? ' ⭐' : ''}`);
        console.log(`   Relevance: ${persona.relevance}`);
        console.log('');
      });
      
      // Display evaluation
      console.log('\n📊 Evaluation Scores:');
      Object.entries(evaluation.scores).forEach(([key, value]) => {
        console.log(`   ${key}: ${value}/10`);
      });
      
      // Save individual test result
      const filename = `test-result-${testCase.name.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.json`;
      fs.writeFileSync(filename, JSON.stringify(evaluation, null, 2));
      console.log(`\n💾 Results saved to ${filename}`);
      
      return evaluation;
    } else {
      console.log('❌ No personas generated');
      console.log('Response:', JSON.stringify(result, null, 2));
      return null;
    }
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    return null;
  }
}

function evaluatePersonas(personas, testCase) {
  const scores = {
    specificity: 0,
    relevance: 0,
    diversity: 0,
    accuracy: 0
  };
  
  console.log('\n📊 Evaluating personas against expected:', {
    generated: personas.map(p => p.role),
    expected: testCase.expectedKeyPersonas
  });
  
  // Specificity: Check for generic vs specific roles
  const genericRoles = ['User', 'Stakeholder', 'Customer', 'Manager', 'Specialist', 'Primary', 'Secondary'];
  const specificCount = personas.filter(p => 
    !genericRoles.some(generic => p.role === generic || 
      (p.role.includes(generic) && p.role.split(' ').length <= 2))
  ).length;
  scores.specificity = Math.round((specificCount / personas.length) * 10);
  
  // Relevance: Check if expected key personas are present (partial matching)
  let matchedExpected = 0;
  testCase.expectedKeyPersonas.forEach(expected => {
    const found = personas.some(p => {
      const roleNormalized = p.role.toLowerCase();
      const expectedNormalized = expected.toLowerCase();
      
      // Check for exact match or partial match
      return roleNormalized.includes(expectedNormalized) ||
             expectedNormalized.includes(roleNormalized) ||
             // Special cases for common variations
             (expectedNormalized === 'cfo' && roleNormalized.includes('finance')) ||
             (expectedNormalized === 'saas' && (roleNormalized.includes('software') || roleNormalized.includes('saas'))) ||
             (expectedNormalized === 'small business' && roleNormalized.includes('business owner')) ||
             (expectedNormalized === 'enterprise' && roleNormalized.includes('enterprise')) ||
             (expectedNormalized === 'seo professional' && roleNormalized.includes('marketing')) ||
             (expectedNormalized === 'startup founder' && roleNormalized.includes('founder'))
    });
    if (found) matchedExpected++;
  });
  scores.relevance = Math.round((matchedExpected / testCase.expectedKeyPersonas.length) * 10);
  
  // Diversity: Check role variety
  const uniqueRoleTypes = new Set(personas.map(p => p.role.split(' ').pop()));
  scores.diversity = Math.min(10, Math.round((uniqueRoleTypes.size / personas.length) * 15));
  
  // Accuracy: Industry-specific checks
  let accuracyScore = 0;
  
  if (testCase.name.includes('Stripe')) {
    // Payment processing specific checks
    const hasFinance = personas.some(p => 
      p.role.toLowerCase().includes('cfo') || 
      p.role.toLowerCase().includes('finance') ||
      p.role.toLowerCase().includes('payment')
    );
    const hasDeveloper = personas.some(p => 
      p.role.toLowerCase().includes('developer') ||
      p.role.toLowerCase().includes('engineer')
    );
    const hasEcommerce = personas.some(p => 
      p.role.toLowerCase().includes('commerce') ||
      p.role.toLowerCase().includes('marketplace') ||
      p.role.toLowerCase().includes('platform')
    );
    accuracyScore = (hasFinance ? 3 : 0) + (hasDeveloper ? 4 : 0) + (hasEcommerce ? 3 : 0);
  } else if (testCase.name.includes('Notion')) {
    // Productivity tool specific checks
    const hasProductivity = personas.some(p => 
      p.role.toLowerCase().includes('manager') ||
      p.role.toLowerCase().includes('team') ||
      p.role.toLowerCase().includes('knowledge')
    );
    const hasCreative = personas.some(p => 
      p.role.toLowerCase().includes('content') ||
      p.role.toLowerCase().includes('creative') ||
      p.role.toLowerCase().includes('writer')
    );
    const hasStudent = personas.some(p => 
      p.role.toLowerCase().includes('student') ||
      p.role.toLowerCase().includes('academic')
    );
    accuracyScore = (hasProductivity ? 4 : 0) + (hasCreative ? 3 : 0) + (hasStudent ? 3 : 0);
  } else if (testCase.name.includes('Webflow')) {
    // No-code builder specific checks
    const hasDesigner = personas.some(p => 
      p.role.toLowerCase().includes('designer') ||
      p.role.toLowerCase().includes('design')
    );
    const hasAgency = personas.some(p => 
      p.role.toLowerCase().includes('agency') ||
      p.role.toLowerCase().includes('freelance')
    );
    const hasMarketing = personas.some(p => 
      p.role.toLowerCase().includes('marketing') ||
      p.role.toLowerCase().includes('seo') ||
      p.role.toLowerCase().includes('content')
    );
    accuracyScore = (hasDesigner ? 4 : 0) + (hasAgency ? 3 : 0) + (hasMarketing ? 3 : 0);
  } else if (testCase.name.includes('Salesforce')) {
    // Enterprise CRM specific checks
    const hasSales = personas.some(p => 
      p.role.toLowerCase().includes('sales') ||
      p.role.toLowerCase().includes('vp')
    );
    const hasIT = personas.some(p => 
      p.role.toLowerCase().includes('it') ||
      p.role.toLowerCase().includes('administrator') ||
      p.role.toLowerCase().includes('developer')
    );
    const hasEnterprise = personas.some(p => 
      p.role.toLowerCase().includes('enterprise') ||
      p.role.toLowerCase().includes('executive')
    );
    accuracyScore = (hasSales ? 4 : 0) + (hasIT ? 3 : 0) + (hasEnterprise ? 3 : 0);
  } else if (testCase.name.includes('Figma')) {
    // Design tool specific checks
    const hasDesigner = personas.some(p => 
      p.role.toLowerCase().includes('designer') ||
      p.role.toLowerCase().includes('design')
    );
    const hasProduct = personas.some(p => 
      p.role.toLowerCase().includes('product')
    );
    const hasAgency = personas.some(p => 
      p.role.toLowerCase().includes('agency') ||
      p.role.toLowerCase().includes('freelance')
    );
    accuracyScore = (hasDesigner ? 4 : 0) + (hasProduct ? 3 : 0) + (hasAgency ? 3 : 0);
  }
  
  scores.accuracy = Math.min(10, accuracyScore);
  
  return scores;
}

// Run the selected test
if (testCaseIndex >= 0 && testCaseIndex < TEST_CASES.length) {
  const testCase = TEST_CASES[testCaseIndex];
  console.log(`🚀 Running single test: ${testCase.name}\n`);
  testLandingPage(testCase).catch(console.error);
} else {
  console.log('Please provide a valid test case index (0-4)');
  TEST_CASES.forEach((tc, idx) => {
    console.log(`${idx}: ${tc.name}`);
  });
}