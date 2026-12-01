/**
 * 主脚本入口和动画循环
 */

import * as THREE from './lib/three.module.min.js';
import { OrbitControls } from './lib/OrbitControls.js';
import * as TWEEN from './lib/tween.module.js';
import { scene, camera, renderer, initScene, createStars, createLights, solarTermMarkerObjects, createOrbit, createEclipticPlane, updateEclipticLabel } from './scene.js';
import { earth, earthGroup, createEarth, createEarthGrid, updateEarthPosition } from './earth.js';
import { sunGroup, sunLight, createSun, updateSunPosition } from './sun.js';
import { controls, addCameraControls, addKeyboardControls, updateCameraPosition } from './controls.js';
import { solarTerms, currentDay, currentTerm, isPlaying, animationSpeed, updateCurrentDay, setCurrentTerm } from './data.js';
import { initUI, updateUI } from './ui.js';
import { initHandTrack, isHandTrackActive } from './handtrack.js';

// 全局变量
let lastTime = 0;
let isControlsActive = false;

// 场景初始化函数
function init() {
    // 初始化场景
    initScene();
    
    // 创建太阳
    createSun();
    
    // 创建地球
    createEarth();
    
    // 创建轨道
    createOrbit();
    
    // 创建黄道平面
    createEclipticPlane();
    
    // 创建星空背景
    createStars();
    
    // 创建光源
    createLights();
    
    // 创建经纬线网格
    createEarthGrid();
    
    // 添加相机控制
    addCameraControls();
    
    // 添加键盘控制
    addKeyboardControls();
    
    // 初始化UI
    initUI();
    
    // 初始化手势控制
    initHandTrack();
    
    // 添加窗口大小调整监听
    handleWindowResize();
    
    // 开始动画
    animate();
}

// 确定当前节气
function determineCurrentTerm() {
    // 计算当前节气
    let closestTerm = solarTerms[0];
    let minDistance = Math.abs(currentDay - solarTerms[0].day);
    
    solarTerms.forEach(term => {
        let distance = Math.abs(currentDay - term.day);
        if (distance > 180) distance = 365 - distance;
        
        if (distance < minDistance) {
            minDistance = distance;
            closestTerm = term;
        }
    });
    
    setCurrentTerm(closestTerm);
}

// 将关键函数添加到全局作用域，使其在其他模块中可用
window.determineCurrentTerm = determineCurrentTerm;

// 更新场景
function updateScene() {
    // 更新地球位置
    updateEarthPosition();
    
    // 确定当前节气
    determineCurrentTerm();
    
    // 更新太阳直射点可视化
    updateSunPosition();
    
    // 计算北京(40°N)的太阳高度角
    const sunDeclinationDegrees = calculateSunDeclination();
    const latitude = 40.0;
    const sunAltitude = 90 - Math.abs(latitude - sunDeclinationDegrees);
    
    // 更新UI
    updateUI();
    
    // 更新季节标签位置
    updateSeasonLabels();
    
    // 标记当前节气位置
    highlightCurrentSolarTerm();
}

// 将场景更新函数添加到全局作用域
window.updateScene = updateScene;

// 标记当前节气
function highlightCurrentSolarTerm() {
    if (!solarTermMarkerObjects) return;
    
    // 确保所有节气点的大小保持一致
    solarTermMarkerObjects.forEach(marker => {
        // 所有节气标记点保持相同大小，不再有放大或脉冲效果
        marker.mesh.scale.set(1, 1, 1);
    });
}

// 监听控制器事件
function setupControlsListener() {
    if (controls) {
        controls.addEventListener('start', function() {
            isControlsActive = true;
        });
        
        controls.addEventListener('end', function() {
            isControlsActive = false;
        });
        
        controls.addEventListener('change', function() {
            // 相机移动时立即更新标签位置
            requestAnimationFrame(updateSeasonLabels);
        });
    }
}

// 动画循环
function animate(time) {
    requestAnimationFrame(animate);
    
    // 计算时间差，用于平滑动画
    const deltaTime = time - lastTime;
    lastTime = time;
    
    // 更新TWEEN动画（确保平滑过渡动画能够持续进行）
    TWEEN.update();
    
    // 处理WSAD键盘移动
    updateCameraPosition();
    
    // 检查用户是否正在拖动滑块
    const timeSlider = document.getElementById('timeSlider');
    const userInteracting = timeSlider && timeSlider.dataset.userInteracting === 'true';
    
    // 只有在播放状态且用户不拖动滑块时才自动更新天数
    if (isPlaying && !userInteracting) {
        let newDay = currentDay + animationSpeed * 0.3;
        if (newDay > 365) newDay = 0;
        updateCurrentDay(newDay);
        
        // 更新时间滑块，但不触发事件
        if (timeSlider) {
            timeSlider.value = Math.round(currentDay);
        }
        
        // 在更新场景前确定当前节气
        determineCurrentTerm();
        updateScene();
    } else {
        // 即使在模拟暂停时也更新太阳自转
        updateSunPosition();
    }
    
    // 太阳组微微旋转 - 为了视觉效果
    // 注意：太阳本体的自转已经在updateSunPosition中处理
    sunGroup.rotation.y += 0.0005;
    
    // 地球自转 - 即使模拟暂停时也保持自转
    // 地球沿着自转轴旋转，考虑地轴倾斜
    earth.rotateOnAxis(new THREE.Vector3(0, 1, 0), 0.01);
    
    // 即使暂停时也更新季节标签位置（以应对相机移动）
    updateSeasonLabels();
    
    // 更新黄道平面标签位置
    updateEclipticLabel();
    
    // 标记当前节气位置（即使模拟暂停也更新）
    highlightCurrentSolarTerm();
    
    // 更新控制器
    if (controls) {
        controls.update();
    }
    
    renderer.render(scene, camera);
}

// 计算太阳赤纬角度（度）
function calculateSunDeclination() {
    // 计算太阳黄纬（季节角）
    const angle = (currentDay / 365) * Math.PI * 2;
    const declination = 23.433 * Math.sin(angle - Math.PI / 2);
    return declination;
}

// 窗口调整处理
function handleWindowResize() {
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}

// 更新季节标签位置
function updateSeasonLabels() {
    // 更新代码由scene.js中的updateSolarTermLabels函数处理
    if (typeof window.updateSolarTermLabels === 'function') {
        window.updateSolarTermLabels();
    }
}

// 初始化
init();
// 确保在开始前currentTerm是有效的
determineCurrentTerm();
setupControlsListener();
updateScene(); 