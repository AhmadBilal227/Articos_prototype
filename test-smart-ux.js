#!/usr/bin/env node

// Test the new smart UX approach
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

async function testSmartUX() {
  console.log('🚀 Testing NEW Smart UX Flow...\n');
  
  const sessionId = "smart-test-" + Date.now();
  
  // Test 1: URL should proceed immediately or with minimal clarification
  console.log('Test 1: Direct URL submission');
  console.log('Expected: EITHER immediate personas OR single clarification question');
  console.log('---');
  
  const request1 = {
    message: "https://articos.com",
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
    const response1 = await makeRequest(request1);
    console.log(`✅ Status: ${response1.personas ? '🎯 IMMEDIATE PERSONAS' : '❓ Quick clarification'}`);
    console.log(`   Response: ${response1.response.substring(0, 100)}${response1.response.length > 100 ? '...' : ''}`);
    
    if (response1.personas) {
      console.log(`   🎉 SUCCESS: Generated ${response1.personas.length} personas immediately!`);
      console.log(`   Primary personas: ${response1.personas.filter(p => p.preSelected).map(p => p.role).join(', ')}`);
      return; // Test passed!
    }
    
    // Check if it's a concise clarification (not a wall of text)
    const isShortClarification = response1.response.length < 200;
    console.log(`   📏 Clarification length: ${response1.response.length} chars (${isShortClarification ? 'GOOD' : 'TOO LONG'})`);
    
    if (!isShortClarification) {
      console.log('   ❌ FAIL: Still asking too many questions!');
      return;
    }
    
    // Test 2: Provide minimal clarification
    console.log('\nTest 2: Minimal clarification response');
    console.log('Expected: Immediate persona generation');
    console.log('---');
    
    const request2 = {
      message: "User testing research",
      sessionId,
      state: response1.state
    };
    
    const response2 = await makeRequest(request2);
    console.log(`✅ Status: ${response2.personas ? '🎯 PERSONAS GENERATED' : '❓ More questions'}`);
    
    if (response2.personas) {
      console.log(`   🎉 SUCCESS: Generated ${response2.personas.length} personas after 1 clarification!`);
      console.log(`   Primary personas: ${response2.personas.filter(p => p.preSelected).map(p => p.role).join(', ')}`);
      
      // Check for smart context logging
      if (response2.debug && response2.debug.pipelineStatus) {
        const stages = Object.keys(response2.debug.pipelineStatus.stages);
        const hasSmartContext = stages.some(stage => stage.includes('smart'));
        console.log(`   🔍 Smart context logging: ${hasSmartContext ? 'DETECTED' : 'NOT FOUND'}`);
      }
    } else {
      console.log(`   ❌ FAIL: Still asking for more context after clarification`);
      console.log(`   Response: ${response2.response.substring(0, 150)}...`);
    }
    
  } catch (error) {
    console.error(`❌ Test failed: ${error.message}`);
  }
}

// Test comparison
async function testComparison() {
  console.log('\n📊 UX COMPARISON:\n');
  
  console.log('OLD FLOW (before):');
  console.log('1. User: "https://clay.com"');
  console.log('2. System: [Wall of 15+ detailed questions]');
  console.log('3. User: [Comprehensive response required]');
  console.log('4. System: Generates personas');
  console.log('👎 Result: High friction, abandonment risk\n');
  
  console.log('NEW FLOW (smart):');
  console.log('1. User: "https://clay.com"'); 
  console.log('2. System: "What type of research?" OR immediate personas');
  console.log('3. User: "User testing" (if clarification needed)');
  console.log('4. System: Generates personas');
  console.log('👍 Result: Low friction, fast results\n');
}

// Run tests
if (require.main === module) {
  testComparison();
  testSmartUX().catch((error) => {
    console.error('\n❌ Smart UX test FAILED:', error.message);
    process.exit(1);
  });
}

module.exports = { testSmartUX };