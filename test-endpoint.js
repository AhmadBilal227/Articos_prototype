#!/usr/bin/env node

// Simple test to verify the persona generation API works
const http = require('http');

async function testPersonaAPI() {
  console.log('🧪 Testing Persona Generation API...\n');

  const requestData = JSON.stringify({
    message: "I want to test the user personas for https://google.com",
    sessionId: "test-session-" + Date.now(),
    state: {
      phase: "greeting",
      context: {},
      conversationHistory: [],
      lastUserInput: "",
      clarificationAttempts: 0
    }
  });

  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/chat/agentic',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(requestData)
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
          console.log(`✅ Status: ${res.statusCode}`);
          
          if (data.personas && data.personas.length > 0) {
            console.log(`✅ Generated ${data.personas.length} personas:`);
            data.personas.forEach((persona, i) => {
              console.log(`   ${i + 1}. ${persona.role} (${persona.preSelected ? 'preselected' : 'optional'})`);
            });
            
            // Check for route logging debug info
            if (data.debug && data.debug.pipelineStatus) {
              console.log(`\n🔍 Route Info:`);
              console.log(`   Status: ${data.debug.pipelineStatus.status}`);
              console.log(`   Total Events: ${data.debug.pipelineStatus.totalEvents}`);
              if (data.debug.capabilities) {
                console.log(`   Capabilities: ${data.debug.capabilities.join(', ')}`);
              }
            }
            
            console.log('\n✅ Test PASSED: Persona generation working correctly!');
          } else {
            console.log('❌ No personas generated');
            console.log('Response:', JSON.stringify(data, null, 2));
          }
          
          resolve(data);
        } catch (error) {
          console.error('❌ Error parsing response:', error.message);
          console.error('Raw response:', responseBody);
          reject(error);
        }
      });
    });

    req.on('error', (error) => {
      console.error(`❌ Request error: ${error.message}`);
      
      if (error.code === 'ECONNREFUSED') {
        console.log('\n💡 Make sure the Next.js server is running:');
        console.log('   npm run dev');
      }
      
      reject(error);
    });

    req.write(requestData);
    req.end();
  });
}

// Only run if executed directly
if (require.main === module) {
  testPersonaAPI().catch((error) => {
    console.error('\n❌ Test FAILED:', error.message);
    process.exit(1);
  });
}

module.exports = { testPersonaAPI };