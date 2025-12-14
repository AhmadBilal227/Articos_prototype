const fs = require('fs');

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
             (expectedNormalized === 'saas' && roleNormalized.includes('software')) ||
             (expectedNormalized === 'small business' && roleNormalized.includes('business owner')) ||
             (expectedNormalized === 'enterprise' && roleNormalized.includes('enterprise')) ||
             (expectedNormalized === 'seo professional' && roleNormalized.includes('marketing'))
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
  }
  
  scores.accuracy = Math.min(10, accuracyScore);
  
  return scores;
}

async function runAllTests() {
  console.log('🚀 Starting Landing Page Persona Tests\n');
  
  const results = [];
  
  for (const testCase of TEST_CASES) {
    const result = await testLandingPage(testCase);
    if (result) {
      results.push(result);
    }
    
    // Wait between tests
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
  
  // Generate summary report
  console.log(`\n${'='.repeat(80)}`);
  console.log('📋 SUMMARY REPORT');
  console.log(`${'='.repeat(80)}\n`);
  
  const avgScores = {
    specificity: 0,
    relevance: 0,
    diversity: 0,
    accuracy: 0
  };
  
  results.forEach(result => {
    console.log(`\n${result.testCase}:`);
    console.log(`  Overall Score: ${Object.values(result.scores).reduce((a,b) => a+b, 0)}/40`);
    Object.entries(result.scores).forEach(([key, value]) => {
      avgScores[key] += value;
    });
  });
  
  console.log('\n📊 Average Scores Across All Tests:');
  Object.entries(avgScores).forEach(([key, value]) => {
    console.log(`   ${key}: ${(value / results.length).toFixed(1)}/10`);
  });
  
  // Save detailed results
  fs.writeFileSync(
    'test-results.json',
    JSON.stringify(results, null, 2)
  );
  console.log('\n💾 Detailed results saved to test-results.json');
}

// Run the tests
runAllTests().catch(console.error);