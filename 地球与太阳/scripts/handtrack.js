/**
 * 手势跟踪与控制
 * 使用Handtrack.js实现手势控制功能
 */

import { controls } from './controls.js';
import { setPlaying, isPlaying } from './data.js';

// 全局变量
let handTrackModel = null;
let video = null;
let canvas = null;
let context = null;
let isVideo = false;
let isHandtrackReady = false;
let lastPredictions = [];
let previousHandPositions = [];
let gestureTimer = null;
let lastGestureTime = 0;

// 手势控制参数
const ROTATION_SENSITIVITY = 0.05;
const ZOOM_SENSITIVITY = 0.05;
const PAN_SENSITIVITY = 0.1;
const GESTURE_COOLDOWN = 500; // 手势冷却时间（毫秒）

// 模型参数
const modelParams = {
    flipHorizontal: true,  // 水平翻转视频
    maxNumBoxes: 2,        // 最大检测手数量
    iouThreshold: 0.5,     // 交并比阈值
    scoreThreshold: 0.6    // 检测分数阈值
};

// 初始化手势控制
export function initHandTrack() {
    // 创建视频元素
    video = document.createElement('video');
    video.id = 'handtrack-video';
    video.width = 320;
    video.height = 240;
    video.style.display = 'none';
    document.body.appendChild(video);
    
    // 创建画布元素
    canvas = document.createElement('canvas');
    canvas.id = 'handtrack-canvas';
    canvas.width = 320;
    canvas.height = 240;
    canvas.style.position = 'absolute';
    canvas.style.bottom = '10px';
    canvas.style.right = '10px';
    canvas.style.zIndex = '100';
    canvas.style.border = '2px solid #ffffff';
    canvas.style.borderRadius = '5px';
    document.body.appendChild(canvas);
    
    // 获取2D上下文
    context = canvas.getContext('2d');
    
    // 创建控制面板
    createHandtrackControlPanel();
    
    // 加载模型
    console.log('正在加载手部跟踪模型...');
    handTrack.load(modelParams).then(model => {
        console.log('模型已加载');
        handTrackModel = model;
        isHandtrackReady = true;
        
        // 显示启动按钮
        document.getElementById('start-handtrack').style.display = 'block';
    }).catch(err => {
        console.error('加载模型失败:', err);
    });
}

// 启动视频
function startVideo() {
    handTrack.startVideo(video).then(status => {
        if (status) {
            console.log('视频已启动');
            isVideo = true;
            document.getElementById('start-handtrack').style.display = 'none';
            document.getElementById('stop-handtrack').style.display = 'block';
            canvas.style.display = 'block';
            
            // 开始定期预测
            runDetection();
        } else {
            console.error('无法启动视频');
        }
    });
}

// 停止视频
function stopVideo() {
    if (isVideo) {
        handTrack.stopVideo(video);
        isVideo = false;
        document.getElementById('start-handtrack').style.display = 'block';
        document.getElementById('stop-handtrack').style.display = 'none';
        canvas.style.display = 'none';
    }
}

// 运行手部检测
function runDetection() {
    if (isVideo) {
        handTrackModel.detect(video).then(predictions => {
            // 绘制结果到画布
            handTrackModel.renderPredictions(predictions, canvas, context, video);
            
            // 处理手势
            processHandGestures(predictions);
            
            // 保存上一帧的预测结果
            lastPredictions = predictions;
            
            // 继续下一帧检测
            requestAnimationFrame(runDetection);
        }).catch(err => {
            console.error('运行检测出错:', err);
        });
    }
}

// 处理手势
function processHandGestures(predictions) {
    // 清除超过一定时间的历史位置
    const now = Date.now();
    previousHandPositions = previousHandPositions.filter(p => now - p.time < 500);
    
    // 如果没有检测到手，直接返回
    if (!predictions || predictions.length === 0) return;
    
    // 将当前手的位置添加到历史记录
    predictions.forEach(pred => {
        const hand = {
            x: pred.bbox[0] + pred.bbox[2] / 2,
            y: pred.bbox[1] + pred.bbox[3] / 2,
            width: pred.bbox[2],
            height: pred.bbox[3],
            time: now
        };
        previousHandPositions.push(hand);
    });
    
    // 如果检测到两只手，处理双手手势
    if (predictions.length === 2) {
        processTwoHandGestures(predictions);
    } 
    // 如果检测到一只手，处理单手手势
    else if (predictions.length === 1) {
        processOneHandGesture(predictions[0]);
    }
}

// 处理单手手势
function processOneHandGesture(prediction) {
    // 获取当前手的中心位置
    const handX = prediction.bbox[0] + prediction.bbox[2] / 2;
    const handY = prediction.bbox[1] + prediction.bbox[3] / 2;
    
    // 找到最近的历史位置（排除当前帧）
    const recentPositions = previousHandPositions.filter(p => 
        p.time < Date.now() - 50 && p.time > Date.now() - 200);
    
    if (recentPositions.length > 0) {
        // 计算手的移动方向和距离
        const lastPosition = recentPositions[recentPositions.length - 1];
        const deltaX = handX - lastPosition.x;
        const deltaY = handY - lastPosition.y;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        
        // 如果移动距离足够大，执行相应手势
        if (distance > 15) {
            // 单手水平移动 - 旋转场景
            if (Math.abs(deltaX) > Math.abs(deltaY) && controls) {
                controls.rotateLeft(deltaX * ROTATION_SENSITIVITY);
            } 
            // 单手垂直移动 - 上下旋转
            else if (Math.abs(deltaY) > Math.abs(deltaX) && controls) {
                controls.rotateUp(deltaY * ROTATION_SENSITIVITY);
            }
        }
        
        // 手掌张开/握拳检测 (简单实现，基于手的宽高比)
        const aspectRatio = prediction.bbox[2] / prediction.bbox[3];
        
        // 如果手掌张开（宽高比较大）
        if (aspectRatio > 1.4 && canTriggerGesture()) {
            // 暂停/播放切换
            setPlaying(!isPlaying);
            document.getElementById('playPause').textContent = isPlaying ? '⏸️' : '▶️';
            lastGestureTime = Date.now();
        }
    }
}

// 处理双手手势
function processTwoHandGestures(predictions) {
    // 获取两只手的中心位置
    const hand1 = {
        x: predictions[0].bbox[0] + predictions[0].bbox[2] / 2,
        y: predictions[0].bbox[1] + predictions[0].bbox[3] / 2
    };
    
    const hand2 = {
        x: predictions[1].bbox[0] + predictions[1].bbox[2] / 2,
        y: predictions[1].bbox[1] + predictions[1].bbox[3] / 2
    };
    
    // 找到最近的历史双手位置
    const recentFrames = [];
    for (let i = 0; i < previousHandPositions.length - 1; i++) {
        if (previousHandPositions[i].time === previousHandPositions[i + 1].time &&
            previousHandPositions[i].time < Date.now() - 50 &&
            previousHandPositions[i].time > Date.now() - 200) {
            recentFrames.push({
                hand1: previousHandPositions[i],
                hand2: previousHandPositions[i + 1],
                time: previousHandPositions[i].time
            });
        }
    }
    
    if (recentFrames.length > 0) {
        const lastFrame = recentFrames[recentFrames.length - 1];
        
        // 计算当前两手距离
        const currentDistance = Math.sqrt(
            Math.pow(hand1.x - hand2.x, 2) + 
            Math.pow(hand1.y - hand2.y, 2)
        );
        
        // 计算历史两手距离
        const previousDistance = Math.sqrt(
            Math.pow(lastFrame.hand1.x - lastFrame.hand2.x, 2) + 
            Math.pow(lastFrame.hand1.y - lastFrame.hand2.y, 2)
        );
        
        // 计算距离变化
        const distanceDelta = currentDistance - previousDistance;
        
        // 两手同时移动 - 平移场景
        const hand1Delta = {
            x: hand1.x - lastFrame.hand1.x,
            y: hand1.y - lastFrame.hand1.y
        };
        
        const hand2Delta = {
            x: hand2.x - lastFrame.hand2.x,
            y: hand2.y - lastFrame.hand2.y
        };
        
        // 如果两手移动方向一致，执行平移
        if (Math.sign(hand1Delta.x) === Math.sign(hand2Delta.x) && 
            Math.sign(hand1Delta.y) === Math.sign(hand2Delta.y) &&
            (Math.abs(hand1Delta.x) > 5 || Math.abs(hand1Delta.y) > 5)) {
            
            // 计算平均移动
            const avgDeltaX = (hand1Delta.x + hand2Delta.x) / 2;
            const avgDeltaY = (hand1Delta.y + hand2Delta.y) / 2;
            
            if (controls) {
                controls.panLeft(avgDeltaX * PAN_SENSITIVITY);
                controls.panUp(avgDeltaY * PAN_SENSITIVITY);
            }
        }
        // 两手距离变化 - 缩放场景
        else if (Math.abs(distanceDelta) > 5) {
            if (controls) {
                if (distanceDelta > 0) {
                    // 两手分开 - 放大
                    controls.dollyOut(1 + distanceDelta * ZOOM_SENSITIVITY);
                } else {
                    // 两手靠近 - 缩小
                    controls.dollyIn(1 - distanceDelta * ZOOM_SENSITIVITY);
                }
            }
        }
    }
}

// 检查是否可以触发手势（防止手势频繁触发）
function canTriggerGesture() {
    return Date.now() - lastGestureTime > GESTURE_COOLDOWN;
}

// 创建手势控制面板
function createHandtrackControlPanel() {
    const panel = document.createElement('div');
    panel.id = 'handtrack-panel';
    panel.style.position = 'absolute';
    panel.style.bottom = '260px';
    panel.style.right = '10px';
    panel.style.zIndex = '100';
    panel.style.background = 'rgba(0, 0, 0, 0.7)';
    panel.style.padding = '10px';
    panel.style.borderRadius = '5px';
    panel.style.color = '#ffffff';
    panel.innerHTML = `
        <div style="text-align: center; margin-bottom: 10px;">
            <h4 style="margin: 0; color: #ffd700;">手势控制</h4>
        </div>
        <div>
            <button id="start-handtrack" style="display: none; width: 100%; margin: 5px 0; padding: 5px; background: #4caf50; border: none; color: white; border-radius: 3px; cursor: pointer;">启用手势控制</button>
            <button id="stop-handtrack" style="display: none; width: 100%; margin: 5px 0; padding: 5px; background: #f44336; border: none; color: white; border-radius: 3px; cursor: pointer;">停用手势控制</button>
        </div>
        <div id="handtrack-tips" style="font-size: 12px; margin-top: 10px;">
            <p>单手横向移动：旋转场景</p>
            <p>单手纵向移动：上下倾斜</p>
            <p>手掌张开/握拳：播放/暂停</p>
            <p>双手同向移动：平移场景</p>
            <p>双手捏合/张开：缩放场景</p>
        </div>
    `;
    document.body.appendChild(panel);
    
    // 添加事件监听
    document.getElementById('start-handtrack').addEventListener('click', startVideo);
    document.getElementById('stop-handtrack').addEventListener('click', stopVideo);
}

// 手势控制是否激活
export function isHandTrackActive() {
    return isVideo && isHandtrackReady;
} 