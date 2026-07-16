// Popup script for YouTube Analytics Pro

document.addEventListener('DOMContentLoaded', function() {
  const buttons = {
    analyzeVideo: document.getElementById('analyzeVideo'),
    extractScript: document.getElementById('extractScript'),
    analyzeViews: document.getElementById('analyzeViews'),
    analyzeTags: document.getElementById('analyzeTags'),
    competitorAnalysis: document.getElementById('competitorAnalysis'),
    bestTime: document.getElementById('bestTime')
  };
  
  const statusDiv = document.getElementById('status');
  
  // Show status message
  function showStatus(message, type = 'info') {
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
    
    setTimeout(() => {
      statusDiv.className = 'status';
    }, 5000);
  }
  
  // Get current tab
  async function getCurrentTab() {
    return new Promise((resolve) => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        resolve(tabs[0]);
      });
    });
  }
  
  // Send message to content script
  async function sendMessageToContent(action, data = {}) {
    try {
      const tab = await getCurrentTab();
      
      if (!tab.url.includes('youtube.com')) {
        showStatus('유튜브 페이지에서 실행해주세요!', 'error');
        return null;
      }
      
      return new Promise((resolve) => {
        chrome.tabs.sendMessage(tab.id, { action, data }, (response) => {
          if (chrome.runtime.lastError) {
            showStatus('페이지를 새로고침하고 다시 시도해주세요.', 'error');
            resolve(null);
          } else {
            resolve(response);
          }
        });
      });
    } catch (error) {
      showStatus('오류가 발생했습니다.', 'error');
      return null;
    }
  }
  
  // Button event listeners
  buttons.analyzeVideo.addEventListener('click', async () => {
    showStatus('영상 분석 중...', 'info');
    const result = await sendMessageToContent('analyzeVideo');
    
    if (result && result.success) {
      showStatus('분석이 완료되었습니다! 팝업에서 결과를 확인하세요.', 'success');
    } else if (result) {
      showStatus(result.message || '분석에 실패했습니다.', 'error');
    }
  });
  
  buttons.extractScript.addEventListener('click', async () => {
    showStatus('스크립트 추출 중...', 'info');
    const result = await sendMessageToContent('extractScript');
    
    if (result && result.success) {
      showStatus('스크립트가 추출되었습니다!', 'success');
    } else if (result) {
      showStatus(result.message || '스크립트 추출에 실패했습니다.', 'error');
    }
  });
  
  buttons.analyzeViews.addEventListener('click', async () => {
    showStatus('조회수 트렌드 분석 중...', 'info');
    const result = await sendMessageToContent('analyzeViews');
    
    if (result && result.success) {
      showStatus('조회수 분석이 완료되었습니다!', 'success');
    } else if (result) {
      showStatus(result.message || '조회수 분석에 실패했습니다.', 'error');
    }
  });
  
  buttons.analyzeTags.addEventListener('click', async () => {
    showStatus('태그 및 SEO 분석 중...', 'info');
    const result = await sendMessageToContent('analyzeTags');
    
    if (result && result.success) {
      showStatus('태그 분석이 완료되었습니다!', 'success');
    } else if (result) {
      showStatus(result.message || '태그 분석에 실패했습니다.', 'error');
    }
  });
  
  buttons.competitorAnalysis.addEventListener('click', async () => {
    showStatus('경쟁 채널 분석 준비 중...', 'info');
    const result = await sendMessageToContent('competitorAnalysis');
    
    if (result && result.success) {
      showStatus('경쟁 채널 분석이 완료되었습니다!', 'success');
    } else if (result) {
      showStatus(result.message || '경쟁 채널 분석에 실패했습니다.', 'error');
    }
  });
  
  buttons.bestTime.addEventListener('click', async () => {
    showStatus('최적 업로드 시간 분석 중...', 'info');
    const result = await sendMessageToContent('bestTime');
    
    if (result && result.success) {
      showStatus('최적 업로드 시간을 찾았습니다!', 'success');
    } else if (result) {
      showStatus(result.message || '분석에 실패했습니다.', 'error');
    }
  });
});
