#!/usr/bin/env node

// Test the complete persona generation flow
const http = require('http');

async function makeRequest(requestData) {
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/chat/agentic',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(JSON.stringify(requestData))
    }
  };

  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let responseBody = '';
      
      res.on('data', (chunk) => {
        responseBody += chunk;
      });
      
      res.on('end', () => {
        try {
          const data = JSON.parse(responseBody);
          resolve(data);
        } catch (error) {
          reject(new Error(`Parse error: ${error.message}. Response: ${responseBody}`));
        }
      });
    });

    req.on('error', reject);
    req.write(JSON.stringify(requestData));
    req.end();
  });
}

async function testFullPersonaFlow() {
  console.log('🧪 Testing Complete Persona Generation Flow...\n');
  
  const sessionId = "test-session-" + Date.now();
  
  // Step 1: Initial URL submission that should trigger persona generation
  console.log('📋 Step 1: Submitting URL for direct persona generation...');
  
  const step1Request = {
    message: "https://clay.com",
    sessionId,
    state: {
      phase: "greeting",
      context: {},
      conversationHistory: [],
      lastUserInput: "",
      clarificationAttempts: 0
    }
  };

  try {
    const step1Response = await makeRequest(step1Request);
    console.log(`   Status: ${step1Response.personas ? 'Generated personas' : 'Needs more context'}`);
    console.log(`   Phase: ${step1Response.phase}`);
    
    if (step1Response.debug && step1Response.debug.pipelineStatus) {
      console.log(`   Pipeline Status: ${step1Response.debug.pipelineStatus.status}`);
      console.log(`   Pipeline Events: ${step1Response.debug.pipelineStatus.totalEvents}`);
    }
    
    // If we have personas, we're done!
    if (step1Response.personas && step1Response.personas.length > 0) {
      console.log(`\n✅ SUCCESS: Generated ${step1Response.personas.length} personas directly!`);
      step1Response.personas.forEach((persona, i) => {
        console.log(`   ${i + 1}. ${persona.role} (${persona.preSelected ? 'preselected' : 'optional'})`);
      });
      
      // Check for route logging
      if (step1Response.debug && step1Response.debug.pipelineStatus) {
        const stages = step1Response.debug.pipelineStatus.stages;
        if (stages.route_selection) {
          console.log(`\n🔍 Route Selection Detected:`);
          console.log(`   Stage: route_selection`);
          console.log(`   Events: ${stages.route_selection.events}`);
        }
      }
      
      return step1Response;
    }
    
    // Step 2: If it asks for clarification, provide a comprehensive response
    console.log('\n📋 Step 2: Providing comprehensive research context...');
    
    const step2Request = {
      message: "I want to research the user personas for the landing page at clay.com. I'm looking to understand who visits this website, what their goals are, and how they might use the product. Please generate personas for user testing research.",
      sessionId,
      state: step1Response.state
    };
    
    const step2Response = await makeRequest(step2Request);
    console.log(`   Status: ${step2Response.personas ? 'Generated personas' : 'Still processing'}`);
    console.log(`   Phase: ${step2Response.phase}`);
    
    if (step2Response.personas && step2Response.personas.length > 0) {
      console.log(`\n✅ SUCCESS: Generated ${step2Response.personas.length} personas after clarification!`);
      step2Response.personas.forEach((persona, i) => {
        console.log(`   ${i + 1}. ${persona.role} (${persona.preSelected ? 'preselected' : 'optional'})`);
      });
      
      // Check for route logging
      if (step2Response.debug && step2Response.debug.pipelineStatus) {
        console.log(`\n🔍 Debug Info:`);
        console.log(`   Pipeline Status: ${step2Response.debug.pipelineStatus.status}`);
        console.log(`   Total Events: ${step2Response.debug.pipelineStatus.totalEvents}`);
        
        const stages = Object.keys(step2Response.debug.pipelineStatus.stages);
        console.log(`   Pipeline Stages: ${stages.join(', ')}`);
        
        if (step2Response.debug.pipelineStatus.stages.route_selection) {
          console.log(`   🎯 Route selection logged successfully!`);
        }
      }
      
      return step2Response;
    }
    
    console.log('\n❌ Test incomplete - no personas generated after two steps');
    console.log('Last response:', JSON.stringify(step2Response, null, 2));
    
  } catch (error) {
    console.error(`❌ Test failed: ${error.message}`);
    throw error;
  }
}

// Run the test
if (require.main === module) {
  testFullPersonaFlow().catch((error) => {
    console.error('\n❌ Full flow test FAILED:', error.message);
    process.exit(1);
  });
}

module.exports = { testFullPersonaFlow };