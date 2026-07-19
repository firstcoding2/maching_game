// Background service worker for YouTube Analytics Pro

// 확장 프로그램 설치 시 실행
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('YouTube Analytics Pro 가 설치되었습니다!');
    
    // 초기 설정 저장
    chrome.storage.local.set({
      installedDate: new Date().toISOString(),
      usageCount: 0,
      lastUsed: null
    });
  } else if (details.reason === 'update') {
    console.log('YouTube Analytics Pro 가 업데이트되었습니다!');
  }
});

// 메시지 리스너 (필요시 확장 기능 추가)
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getVersion') {
    sendResponse({ version: chrome.runtime.getManifest().version });
  }
  return true;
});

// 알람 설정 (선택적 기능 - 향후 구현 예정)
// chrome.alarms.create('dailyReminder', { periodInMinutes: 1440 });

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'dailyReminder') {
    // 매일 알림 로직 (향후 구현)
    console.log('일일 분석 리마인더');
  }
});

console.log('YouTube Analytics Pro background service started!');
