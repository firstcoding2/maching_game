// Content script for YouTube Analytics Pro

// YouTube 데이터 추출 유틸리티 함수들
const YouTubeUtils = {
  // 현재 비디오 ID 추출
  getVideoId() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('v') || window.location.pathname.split('/').pop();
  },
  
  // 비디오 제목 추출
  getVideoTitle() {
    const titleElement = document.querySelector('h1.ytd-video-primary-info-renderer');
    return titleElement ? titleElement.textContent.trim() : '제목 없음';
  },
  
  // 채널 정보 추출
  getChannelInfo() {
    const channelName = document.querySelector('#owner-name a');
    const subscribers = document.querySelector('#owner-sub-count');
    
    return {
      name: channelName ? channelName.textContent.trim() : '알 수 없음',
      subscribers: subscribers ? subscribers.textContent.trim() : '비공개'
    };
  },
  
  // 조회수, 좋아요 등 통계 추출
  getVideoStats() {
    const viewsElement = document.querySelector('.view-count');
    const likesElement = document.querySelector('ytd-toggle-button-renderer:nth-child(1) #text');
    const uploadDate = document.querySelector('.upload-date');
    
    return {
      views: viewsElement ? this.parseNumber(viewsElement.textContent) : 0,
      likes: likesElement ? this.parseNumber(likesElement.textContent) : 0,
      uploadDate: uploadDate ? uploadDate.textContent.trim() : '알 수 없음'
    };
  },
  
  // 태그 추출
  getTags() {
    const keywordsMeta = document.querySelector('meta[name="keywords"]');
    if (keywordsMeta) {
      return keywordsMeta.content.split(',').map(tag => tag.trim());
    }
    return [];
  },
  
  // 설명 추출
  getDescription() {
    const descriptionElement = document.querySelector('#description-inline-expander');
    return descriptionElement ? descriptionElement.textContent.trim() : '';
  },
  
  // 숫자 파싱 (1.2M -> 1200000)
  parseNumber(str) {
    if (!str) return 0;
    str = str.replace(/[^0-9.MK]/gi, '');
    
    const multipliers = { M: 1000000, K: 1000 };
    let multiplier = 1;
    
    for (let letter in multipliers) {
      if (str.toUpperCase().includes(letter)) {
        multiplier = multipliers[letter];
        str = str.replace(letter, '');
      }
    }
    
    return Math.round(parseFloat(str) * multiplier);
  },
  
  // 자막/스크립트 추출 (가능한 경우)
  async extractCaptions() {
    try {
      // YouTube의 내부 API를 통해 자막 정보获取
      const player = document.querySelector('video');
      if (!player) return null;
      
      // 자막 트랙 정보 가져오기
      const tracks = player.textTracks;
      let captions = [];
      
      for (let i = 0; i < tracks.length; i++) {
        const track = tracks[i];
        if (track.kind === 'captions' || track.kind === 'subtitles') {
          track.mode = 'hidden';
          
          for (let j = 0; j < track.cues.length; j++) {
            const cue = track.cues[j];
            captions.push({
              startTime: cue.startTime,
              endTime: cue.endTime,
              text: cue.text
            });
          }
        }
      }
      
      return captions.length > 0 ? captions : null;
    } catch (error) {
      console.error('자막 추출 오류:', error);
      return null;
    }
  }
};

// 분석 결과 표시용 UI 생성
function createAnalysisPanel(title, content) {
  // 기존 패널 제거
  const existingPanel = document.getElementById('yt-analytics-panel');
  if (existingPanel) {
    existingPanel.remove();
  }
  
  const panel = document.createElement('div');
  panel.id = 'yt-analytics-panel';
  panel.innerHTML = `
    <div class="yt-analytics-header">
      <h3>${title}</h3>
      <button class="yt-analytics-close">×</button>
    </div>
    <div class="yt-analytics-content">${content}</div>
  `;
  
  // 스타일 추가
  panel.style.cssText = `
    position: fixed;
    top: 80px;
    right: 20px;
    width: 400px;
    max-height: 500px;
    background: white;
    border-radius: 12px;
    box-shadow: 0 10px 40px rgba(0,0,0,0.3);
    z-index: 10000;
    overflow: hidden;
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  `;
  
  document.body.appendChild(panel);
  
  // 닫기 버튼 이벤트
  panel.querySelector('.yt-analytics-close').addEventListener('click', () => {
    panel.remove();
  });
  
  return panel;
}

// 메시지 리스너 설정
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Received message:', request);
  
  switch (request.action) {
    case 'analyzeVideo':
      handleVideoAnalysis(sendResponse);
      return true;
      
    case 'extractScript':
      handleScriptExtraction(sendResponse);
      return true;
      
    case 'analyzeViews':
      handleViewsAnalysis(sendResponse);
      return true;
      
    case 'analyzeTags':
      handleTagsAnalysis(sendResponse);
      return true;
      
    case 'competitorAnalysis':
      handleCompetitorAnalysis(sendResponse);
      return true;
      
    case 'bestTime':
      handleBestTimeAnalysis(sendResponse);
      return true;
      
    default:
      sendResponse({ success: false, message: '알 수 없는 요청입니다.' });
  }
});

// 영상 상세 분석
async function handleVideoAnalysis(sendResponse) {
  try {
    const videoId = YouTubeUtils.getVideoId();
    const title = YouTubeUtils.getVideoTitle();
    const channelInfo = YouTubeUtils.getChannelInfo();
    const stats = YouTubeUtils.getVideoStats();
    const tags = YouTubeUtils.getTags();
    const description = YouTubeUtils.getDescription();
    
    // 분석 점수 계산
    const score = calculateVideoScore(stats, tags, description);
    
    const content = `
      <div style="padding: 20px;">
        <div style="margin-bottom: 15px;">
          <strong>영상 점수:</strong> 
          <span style="color: ${score >= 70 ? '#4caf50' : score >= 50 ? '#ff9800' : '#f44336'}; font-size: 24px; font-weight: bold;">
            ${score}/100
          </span>
        </div>
        <div style="margin-bottom: 10px;"><strong>제목:</strong> ${title}</div>
        <div style="margin-bottom: 10px;"><strong>채널:</strong> ${channelInfo.name}</div>
        <div style="margin-bottom: 10px;"><strong>구독자:</strong> ${channelInfo.subscribers}</div>
        <div style="margin-bottom: 10px;"><strong>조회수:</strong> ${stats.views.toLocaleString()}</div>
        <div style="margin-bottom: 10px;"><strong>좋아요:</strong> ${stats.likes.toLocaleString()}</div>
        <div style="margin-bottom: 10px;"><strong>업로드:</strong> ${stats.uploadDate}</div>
        <div style="margin-bottom: 10px;"><strong>태그:</strong> ${tags.length}개</div>
        <div style="margin-top: 15px; padding: 10px; background: #e3f2fd; border-radius: 5px;">
          <strong>💡 추천사항:</strong><br>
          ${getRecommendations(score, tags, description)}
        </div>
      </div>
    `;
    
    createAnalysisPanel('📊 영상 상세 분석', content);
    
    sendResponse({ 
      success: true, 
      data: { videoId, title, channelInfo, stats, tags, score } 
    });
  } catch (error) {
    console.error('Video analysis error:', error);
    sendResponse({ success: false, message: '영상 분석 중 오류가 발생했습니다.' });
  }
}

// 스크립트 추출
async function handleScriptExtraction(sendResponse) {
  try {
    const captions = await YouTubeUtils.extractCaptions();
    
    if (captions && captions.length > 0) {
      // 스크립트 텍스트로 변환
      const scriptText = captions.map(c => c.text).join('\n');
      
      // 다운로드 가능한 파일로 저장
      const blob = new Blob([scriptText], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `script_${YouTubeUtils.getVideoId()}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      
      const content = `
        <div style="padding: 20px;">
          <p style="margin-bottom: 15px;">✅ 스크립트가 추출되어 다운로드되었습니다!</p>
          <p style="margin-bottom: 10px;"><strong>문장 수:</strong> ${captions.length}</p>
          <p style="margin-bottom: 10px;"><strong>총 글자수:</strong> ${scriptText.length.toLocaleString()}</p>
          <div style="margin-top: 15px; max-height: 300px; overflow-y: auto; background: #f5f5f5; padding: 10px; border-radius: 5px;">
            <pre style="white-space: pre-wrap; word-wrap: break-word; font-size: 12px;">${scriptText.substring(0, 1000)}${scriptText.length > 1000 ? '...' : ''}</pre>
          </div>
        </div>
      `;
      
      createAnalysisPanel('📝 스크립트 추출 완료', content);
      sendResponse({ success: true, data: { captions, scriptText } });
    } else {
      const content = `
        <div style="padding: 20px;">
          <p style="color: #f44336;">⚠️ 이 영상은 자막을 추출할 수 없습니다.</p>
          <p style="margin-top: 10px; font-size: 12px; color: #666;">
            자막이 있는 영상만 추출 가능합니다.<br>
            YouTube 자동 생성 자막이 활성화된 영상을 사용해주세요.
          </p>
        </div>
      `;
      
      createAnalysisPanel('📝 스크립트 추출', content);
      sendResponse({ success: false, message: '자막을 찾을 수 없습니다.' });
    }
  } catch (error) {
    console.error('Script extraction error:', error);
    sendResponse({ success: false, message: '스크립트 추출 중 오류가 발생했습니다.' });
  }
}

// 조회수 트렌드 분석
function handleViewsAnalysis(sendResponse) {
  try {
    const stats = YouTubeUtils.getVideoStats();
    const videoId = YouTubeUtils.getVideoId();
    
    // 예상 도달률 계산 (간단한 알고리즘)
    const engagementRate = stats.likes > 0 ? ((stats.likes / stats.views) * 100).toFixed(2) : 0;
    
    const content = `
      <div style="padding: 20px;">
        <div style="margin-bottom: 15px;">
          <strong>조회수:</strong> ${stats.views.toLocaleString()}
        </div>
        <div style="margin-bottom: 15px;">
          <strong>인게이지먼트율:</strong> 
          <span style="color: ${engagementRate >= 5 ? '#4caf50' : engagementRate >= 2 ? '#ff9800' : '#f44336'};">
            ${engagementRate}%
          </span>
        </div>
        <div style="margin-bottom: 15px;">
          <strong>예상 일일 조회수:</strong> ~${Math.round(stats.views / 30).toLocaleString()}
        </div>
        <div style="padding: 10px; background: #fff3e0; border-radius: 5px;">
          <strong>📈 분석 인사이트:</strong><br>
          ${getViewInsights(stats.views, engagementRate)}
        </div>
      </div>
    `;
    
    createAnalysisPanel('📈 조회수 트렌드 분석', content);
    sendResponse({ success: true, data: { stats, engagementRate } });
  } catch (error) {
    console.error('Views analysis error:', error);
    sendResponse({ success: false, message: '조회수 분석 중 오류가 발생했습니다.' });
  }
}

// 태그 및 SEO 분석
function handleTagsAnalysis(sendResponse) {
  try {
    const tags = YouTubeUtils.getTags();
    const title = YouTubeUtils.getVideoTitle();
    const description = YouTubeUtils.getDescription();
    
    // 태그 품질 분석
    const tagQuality = analyzeTagQuality(tags, title, description);
    
    const content = `
      <div style="padding: 20px;">
        <div style="margin-bottom: 15px;">
          <strong>태그 수:</strong> ${tags.length}개
          <span style="color: ${tags.length >= 10 ? '#4caf50' : '#ff9800'}; margin-left: 10px;">
            (${tags.length >= 10 ? '적절' : '부족'})
          </span>
        </div>
        <div style="margin-bottom: 15px;">
          <strong>태그 목록:</strong><br>
          <div style="margin-top: 10px;">
            ${tags.map(tag => `<span style="display: inline-block; background: #e3f2fd; padding: 5px 10px; margin: 3px; border-radius: 15px; font-size: 12px;">${tag}</span>`).join('')}
          </div>
        </div>
        <div style="margin-bottom: 15px;">
          <strong>SEO 점수:</strong> 
          <span style="color: ${tagQuality.score >= 70 ? '#4caf50' : tagQuality.score >= 50 ? '#ff9800' : '#f44336'}; font-size: 20px;">
            ${tagQuality.score}/100
          </span>
        </div>
        <div style="padding: 10px; background: #e8f5e9; border-radius: 5px;">
          <strong>💡 SEO 개선 제안:</strong><br>
          ${tagQuality.recommendations.join('<br>')}
        </div>
      </div>
    `;
    
    createAnalysisPanel('🏷️ 태그 및 SEO 분석', content);
    sendResponse({ success: true, data: { tags, tagQuality } });
  } catch (error) {
    console.error('Tags analysis error:', error);
    sendResponse({ success: false, message: '태그 분석 중 오류가 발생했습니다.' });
  }
}

// 경쟁 채널 분석
function handleCompetitorAnalysis(sendResponse) {
  try {
    const channelInfo = YouTubeUtils.getChannelInfo();
    
    // 관련 영상들에서 경쟁 채널 정보 수집
    const relatedVideos = document.querySelectorAll('ytd-compact-video-renderer');
    const competitors = [];
    
    relatedVideos.forEach(video => {
      const chName = video.querySelector('#text a');
      const chSubs = video.querySelector('#owner-sub-count');
      
      if (chName && chName.textContent !== channelInfo.name) {
        competitors.push({
          name: chName.textContent.trim(),
          subscribers: chSubs ? chSubs.textContent.trim() : '비공개'
        });
      }
    });
    
    // 중복 제거
    const uniqueCompetitors = [...new Map(competitors.map(c => [c.name, c])).values()].slice(0, 10);
    
    const content = `
      <div style="padding: 20px;">
        <div style="margin-bottom: 15px;">
          <strong>내 채널:</strong> ${channelInfo.name}
        </div>
        <div style="margin-bottom: 15px;">
          <strong>발견된 경쟁 채널:</strong> ${uniqueCompetitors.length}개
        </div>
        <div style="max-height: 300px; overflow-y: auto;">
          ${uniqueCompetitors.map((c, i) => `
            <div style="padding: 10px; margin: 5px 0; background: ${i % 2 === 0 ? '#f5f5f5' : 'white'}; border-radius: 5px;">
              <strong>${i + 1}. ${c.name}</strong><br>
              <span style="font-size: 12px; color: #666;">구독자: ${c.subscribers}</span>
            </div>
          `).join('')}
        </div>
        <div style="margin-top: 15px; padding: 10px; background: #fff3e0; border-radius: 5px;">
          <strong>🎯 전략 제안:</strong><br>
          경쟁 채널들의 인기 영상을 분석하여 콘텐츠 아이디어를 얻으세요!
        </div>
      </div>
    `;
    
    createAnalysisPanel('🎯 경쟁 채널 분석', content);
    sendResponse({ success: true, data: { channelInfo, competitors: uniqueCompetitors } });
  } catch (error) {
    console.error('Competitor analysis error:', error);
    sendResponse({ success: false, message: '경쟁 채널 분석 중 오류가 발생했습니다.' });
  }
}

// 최적 업로드 시간 분석
function handleBestTimeAnalysis(sendResponse) {
  try {
    // 요일별, 시간별 추천 (일반적인 유튜브 통계를 기반)
    const bestTimes = [
      { day: '월요일', time: '오후 6시 - 9시', reason: '직장인/학생 귀가 시간' },
      { day: '화요일', time: '오후 6시 - 9시', reason: '주간 중 가장 높은 시청률' },
      { day: '수요일', time: '오후 6시 - 9시', reason: '주중 피크 타임' },
      { day: '목요일', time: '오후 6시 - 9시', reason: '주말 전 준비 시간' },
      { day: '금요일', time: '오후 4시 - 7시', reason: '주말 시작, 이른 시간대' },
      { day: '토요일', time: '오전 9시 - 11시', reason: '여유로운 주말 아침' },
      { day: '일요일', time: '오후 7시 - 10시', reason: '다음 주 준비 시간' }
    ];
    
    const content = `
      <div style="padding: 20px;">
        <div style="margin-bottom: 15px; padding: 10px; background: #e3f2fd; border-radius: 5px;">
          <strong>⏰ 일반적 최적 업로드 시간</strong><br>
          <span style="font-size: 12px;">* 실제 최적 시간은 채널 분석 데이터를 확인하세요</span>
        </div>
        <div style="max-height: 300px; overflow-y: auto;">
          ${bestTimes.map(bt => `
            <div style="padding: 10px; margin: 5px 0; border-left: 4px solid #667eea; background: #f9f9f9;">
              <strong>${bt.day}</strong>: ${bt.time}<br>
              <span style="font-size: 11px; color: #666;">${bt.reason}</span>
            </div>
          `).join('')}
        </div>
        <div style="margin-top: 15px; padding: 10px; background: #fff3e0; border-radius: 5px;">
          <strong>💡 팁:</strong><br>
          YouTube 스튜디오 > 분석 > 구독자 활동 시간 탭에서<br>
          내 채널의 실제 최적 시간을 확인하세요!
        </div>
      </div>
    `;
    
    createAnalysisPanel('⏰ 최적 업로드 시간', content);
    sendResponse({ success: true, data: { bestTimes } });
  } catch (error) {
    console.error('Best time analysis error:', error);
    sendResponse({ success: false, message: '최적 시간 분석 중 오류가 발생했습니다.' });
  }
}

// 보조 함수들
function calculateVideoScore(stats, tags, description) {
  let score = 50; // 기본 점수
  
  // 조회수 기반 (10 만 조회수 이상이면 +20)
  if (stats.views >= 100000) score += 20;
  else if (stats.views >= 10000) score += 15;
  else if (stats.views >= 1000) score += 10;
  
  // 태그 수 기반 (10 개 이상이면 +15)
  if (tags.length >= 15) score += 15;
  else if (tags.length >= 10) score += 10;
  else if (tags.length >= 5) score += 5;
  
  // 설명 길이 기반 (200 자 이상이면 +15)
  if (description.length >= 500) score += 15;
  else if (description.length >= 200) score += 10;
  else if (description.length >= 50) score += 5;
  
  // 좋아요 비율 기반
  if (stats.views > 0) {
    const likeRatio = (stats.likes / stats.views) * 100;
    if (likeRatio >= 5) score += 10;
    else if (likeRatio >= 2) score += 5;
  }
  
  return Math.min(100, score);
}

function getRecommendations(score, tags, description) {
  const recs = [];
  
  if (tags.length < 10) {
    recs.push('• 태그를 10 개 이상 추가하세요.');
  }
  
  if (description.length < 200) {
    recs.push('• 영상 설명을 200 자 이상 작성하세요.');
  }
  
  if (score < 50) {
    recs.push('• 썸네일과 제목을 더 매력적으로 만들어보세요.');
    recs.push('• 영상 초반 15 초가 중요합니다!');
  }
  
  if (recs.length === 0) {
    recs.push('• 잘 하고 있습니다! 꾸준한 업로드를 유지하세요.');
  }
  
  return recs.join('<br>');
}

function getViewInsights(views, engagementRate) {
  if (views < 1000) {
    return '초기 단계입니다. SEO 와 홍보에 집중하세요.';
  } else if (views < 10000) {
    return '성장 중입니다. 일관된 업로드 스케줄을 유지하세요.';
  } else if (views < 100000) {
    return '좋은 성과입니다! 커뮤니티 참여를 늘려보세요.';
  } else {
    return '훌륭합니다! 브랜드 협찬을 고려해보세요.';
  }
}

function analyzeTagQuality(tags, title, description) {
  let score = 50;
  const recommendations = [];
  
  // 태그 수 체크
  if (tags.length < 5) {
    score -= 10;
    recommendations.push('태그를 최소 5 개 이상 추가하세요.');
  } else if (tags.length >= 10) {
    score += 15;
  }
  
  // 제목과 태그 일치도
  const titleWords = title.toLowerCase().split(/\s+/);
  const matchingTags = tags.filter(tag => 
    titleWords.some(word => word.length > 3 && tag.toLowerCase().includes(word))
  );
  
  if (matchingTags.length > 0) {
    score += 15;
  } else {
    recommendations.push('제목에 포함된 키워드를 태그에 추가하세요.');
  }
  
  // 설명과 태그 일치도
  const descLower = description.toLowerCase();
  const descMatchingTags = tags.filter(tag => descLower.includes(tag.toLowerCase()));
  
  if (descMatchingTags.length > 0) {
    score += 10;
  } else {
    recommendations.push('설명에도 태그 키워드를 자연스럽게 포함하세요.');
  }
  
  if (recommendations.length === 0) {
    recommendations.push('태그 설정이 훌륭합니다!');
  }
  
  return {
    score: Math.min(100, Math.max(0, score)),
    recommendations
  };
}

// CSS 스타일 동적 추가
const style = document.createElement('style');
style.textContent = `
  .yt-analytics-header {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 15px 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  
  .yt-analytics-header h3 {
    margin: 0;
    font-size: 16px;
  }
  
  .yt-analytics-close {
    background: none;
    border: none;
    color: white;
    font-size: 24px;
    cursor: pointer;
    padding: 0;
    width: 30px;
    height: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    transition: background 0.2s;
  }
  
  .yt-analytics-close:hover {
    background: rgba(255, 255, 255, 0.2);
  }
  
  .yt-analytics-content {
    overflow-y: auto;
    max-height: 440px;
  }
`;

document.head.appendChild(style);

console.log('YouTube Analytics Pro loaded successfully!');
