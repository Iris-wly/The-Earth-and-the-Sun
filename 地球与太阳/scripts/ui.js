/**
 * UI交互功能
 */

import * as THREE from './lib/three.module.min.js';
import * as TWEEN from './lib/tween.module.js';
import { solarTermsData, currentDay, isPlaying, currentTerm, setPlaying, updateCurrentDay } from './data.js';
import { earthGroup } from './earth.js';
import { sunLight } from './sun.js';
import { camera } from './scene.js';
import { controls } from './controls.js';

// 获取UI元素
const timeSlider = document.getElementById('timeSlider');
const dayOfYearElement = document.getElementById('dayOfYear');
const playPauseButton = document.getElementById('playPause');
const resetButton = document.getElementById('reset');
const currentTermElement = document.getElementById('current-term');
const currentDateElement = document.getElementById('current-date');
const sunPositionElement = document.getElementById('sun-position');
const sunAngleElement = document.getElementById('sun-angle');
const termDescriptionElement = document.getElementById('term-description');

// 更新时间和相关显示
function updateTime(day) {
    updateCurrentDay(day);
    // 确保在更新场景之前先确定当前节气
    if (typeof determineCurrentTerm === 'function') {
        determineCurrentTerm();
    }
    if (typeof updateScene === 'function') {
        updateScene();
    }
}

// 添加地球移动到指定位置的动画效果
export function animateEarthToPosition(targetDay) {
    // 计算目标角度 - 使用正确的公式
    const targetAngle = (targetDay / 365) * Math.PI * 2;
    
    // 椭圆轨道参数
    const a = 50;  // 长半轴
    const b = 42;  // 短半轴
    const c = Math.sqrt(a*a - b*b);  // 焦距的一半
    
    // 计算目标位置（太阳位于右侧焦点）
    const targetX = -c + Math.cos(targetAngle) * a;
    const targetZ = Math.sin(targetAngle) * b;
    
    // 获取当前位置
    const startX = earthGroup.position.x;
    const startZ = earthGroup.position.z;
    
    // 计算当前角度（考虑椭圆轨道和太阳位置）
    const currentAngle = Math.atan2(startZ / b, (startX + c) / a);
    
    // 确定是顺时针还是逆时针移动到目标点（选择最短路径）
    let angleDistance = targetAngle - currentAngle;
    
    // 归一化角度差，确保在 -PI 到 PI 之间
    while (angleDistance > Math.PI) angleDistance -= Math.PI * 2;
    while (angleDistance < -Math.PI) angleDistance += Math.PI * 2;
    
    // 创建动画
    // 根据角度距离调整动画持续时间，使地球沿轨道匀速运动
    const angularSpeed = 0.01; // 角速度（弧度/毫秒）
    const duration = Math.abs(angleDistance) / angularSpeed;
    
    // 首先确保停止任何正在进行的动画
    TWEEN.removeAll();
    
    // 使用TWEEN库进行平滑过渡
    new TWEEN.Tween({ angle: currentAngle, day: currentDay })
        .to({ angle: targetAngle, day: targetDay }, duration)
        .easing(TWEEN.Easing.Cubic.InOut)
        .onUpdate(function() {
            // 根据当前角度计算地球位置（考虑椭圆轨道和太阳位置）
            const x = -c + Math.cos(this.angle) * a;
            const z = Math.sin(this.angle) * b;
            
            // 更新地球位置
            earthGroup.position.x = x;
            earthGroup.position.z = z;
            
            // 更新当前天数，使UI和其他元素同步更新
            updateCurrentDay(this.day);
            timeSlider.value = Math.round(currentDay);
            
            // 更新太阳光照方向
            sunLight.target.position.copy(earthGroup.position);
            sunLight.target.updateMatrixWorld();
            
            // 更新场景
            updateScene();
        })
        .onComplete(function() {
            // 确保最终位置完全准确
            earthGroup.position.x = targetX;
            earthGroup.position.z = targetZ;
            updateCurrentDay(targetDay);
            timeSlider.value = targetDay;
            
            // 强制保持暂停状态
            setPlaying(false);
            playPauseButton.textContent = '▶️';
            
            // 更新UI和场景
            updateScene();
            
            // 动画完成后调整相机位置，确保地球在视图中
            adjustCameraToShowEarth();
            
            // 显示节气信息提示
            showTermInfo(targetDay);
        })
        .start();
}

// 显示节气信息提示
function showTermInfo(day) {
    // 查找对应的节气
    const term = solarTermsData.find(term => term.day === day);
    if (!term) return;
    
    // 创建或获取信息提示元素
    let infoPopup = document.getElementById('term-info-popup');
    if (!infoPopup) {
        infoPopup = document.createElement('div');
        infoPopup.id = 'term-info-popup';
        infoPopup.className = 'term-info-popup';
        document.getElementById('container').appendChild(infoPopup);
    }
    
    // 设置信息内容
    infoPopup.innerHTML = `
        <div class="popup-header">${term.name}</div>
        <div class="popup-content">
            <p>${term.description}</p>
            <p>日期：${getDateString()}</p>
            <p>太阳直射点：${sunPositionElement.textContent}</p>
        </div>
    `;
    
    // 显示提示，并设置自动隐藏
    infoPopup.style.display = 'block';
    infoPopup.style.opacity = '1';
    
    // 5秒后自动隐藏
    setTimeout(() => {
        infoPopup.style.opacity = '0';
        setTimeout(() => {
            infoPopup.style.display = 'none';
        }, 500);
    }, 5000);
}

// 调整相机位置以确保地球在视图中
function adjustCameraToShowEarth() {
    // 获取地球当前位置
    const earthPos = earthGroup.position.clone();
    
    // 计算相机到地球的方向向量
    const directionToEarth = new THREE.Vector3()
        .subVectors(earthPos, camera.position)
        .normalize();
    
    // 设置相机位置，确保地球在视图中
    // 计算相机与地球之间的理想距离
    const idealDistance = 100;
    
    // 计算新的相机位置
    const newCameraPos = new THREE.Vector3()
        .copy(earthPos)
        .sub(directionToEarth.multiplyScalar(idealDistance));
    
    // 使用TWEEN平滑移动相机
    new TWEEN.Tween(camera.position)
        .to({
            x: newCameraPos.x,
            y: camera.position.y, // 保持当前高度
            z: newCameraPos.z
        }, 1000)
        .easing(TWEEN.Easing.Cubic.InOut)
        .onUpdate(function() {
            // 让相机始终看向地球
            camera.lookAt(earthPos);
            
            // 更新控制器
            if (controls) {
                controls.target.copy(earthPos);
                controls.update();
            }
            
            // 更新标签位置
            updateSeasonLabels();
        })
        .start();
}

// 将十进制度数转换为度分格式
function decimalToDMS(decimal) {
    // 取绝对值计算
    const absDecimal = Math.abs(decimal);
    
    // 提取度
    const degrees = Math.floor(absDecimal);
    
    // 提取分（剩余小数部分乘以60）
    const minutes = Math.round((absDecimal - degrees) * 60);
    
    // 处理进位（如果分钟为60）
    if (minutes === 60) {
        return `${degrees + 1}°0′`;
    }
    
    return `${degrees}°${minutes}′`;
}

// 更新UI显示
export function updateUI() {
    dayOfYearElement.textContent = `第${Math.round(currentDay)}天`;
    timeSlider.value = currentDay;
    
    // 使用main.js中计算的currentTerm变量，不再重新计算节气
    currentTermElement.textContent = currentTerm.name;
    currentDateElement.textContent = getDateString();
    
    // 计算太阳直射点
    const sunDeclinationDegrees = calculateSunDeclination();
    let sunPositionText = '';
    
    if (Math.abs(sunDeclinationDegrees) < 0.5) {
        sunPositionText = '赤道';
    } else if (sunDeclinationDegrees > 0) {
        sunPositionText = `北纬${decimalToDMS(sunDeclinationDegrees)}`;
    } else {
        sunPositionText = `南纬${decimalToDMS(Math.abs(sunDeclinationDegrees))}`;
    }
    
    sunPositionElement.textContent = sunPositionText;
    
    // 计算太阳高度角（以北京为例，北纬40°）
    const latitude = 40.0;
    const sunAngleDegrees = calculateSunAltitudeAtLatitude(latitude);
    // 太阳高度角也使用度分格式
    sunAngleElement.textContent = `${decimalToDMS(sunAngleDegrees)}`;
    
    // 更新节气描述
    termDescriptionElement.textContent = `${currentTerm.name}：${currentTerm.description}`;
}

// 获取日期字符串（月-日）
function getDateString() {
    // 简单估算月份和日期，非精确值，仅做显示用
    const monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let remainingDays = currentDay;
    let month = 0;
    
    while (remainingDays >= monthDays[month]) {
        remainingDays -= monthDays[month];
        month++;
    }
    
    // 月份从0开始，转为1开始；天数从0开始，转为1开始
    const monthIndex = month + 1;
    const dayIndex = Math.floor(remainingDays + 1);  // 使用Math.floor确保为整数
    
    return `${monthIndex}月${dayIndex}日`;
}

// 计算太阳赤纬（近似值）
function calculateSunDeclination() {
    // 使用正弦函数模拟一年中太阳赤纬的变化，范围在±23.44°之间
    const angle = (currentDay / 365) * Math.PI * 2;
    // 需要偏移，使得在第80天（春分）时太阳赤纬为0
    const phaseShift = Math.PI / 2;
    return 23.433 * Math.sin(angle - phaseShift);
}

// 计算给定纬度的太阳高度角（近似值）
function calculateSunAltitudeAtLatitude(latitude) {
    const sunDeclination = calculateSunDeclination();
    // 太阳高度角 = 90° - |观测点纬度 - 太阳直射点纬度|
    return 90 - Math.abs(latitude - sunDeclination);
}

// 绑定事件
function bindEvents() {
    // 时间滑块事件 - 添加额外的事件监听器
    // 当鼠标按下滑块时
    timeSlider.addEventListener('mousedown', () => {
        // 标记用户正在交互，即使在暂停状态也允许拖动
        timeSlider.dataset.userInteracting = 'true';
    });
    
    // 当鼠标释放时
    document.addEventListener('mouseup', () => {
        if (timeSlider.dataset.userInteracting === 'true') {
            // 用户完成交互，获取最终值
            const dayValue = parseInt(timeSlider.value);
            
            // 不再暂停播放，保持原有播放状态
            // 移除下面两行，不再强制暂停
            // setPlaying(false);
            // playPauseButton.textContent = '▶️';
            
            // 直接更新当前天数，不使用动画过渡
            updateCurrentDay(dayValue);
            
            // 手动触发场景更新和节气确定
            if (typeof window.determineCurrentTerm === 'function') {
                window.determineCurrentTerm();
            }
            if (typeof window.updateScene === 'function') {
                window.updateScene();
            } else {
                // 至少更新UI
                updateUI();
            }
            
            // 重置交互状态
            timeSlider.dataset.userInteracting = 'false';
        }
    });
    
    // input事件 - 确保在滑动时实时更新节气和UI
    timeSlider.addEventListener('input', () => {
        // 只在用户交互时响应
        if (timeSlider.dataset.userInteracting === 'true') {
            const dayValue = parseInt(timeSlider.value);
            
            // 更新当前天数
            updateCurrentDay(dayValue);
            
            // 确定当前节气
            if (typeof window.determineCurrentTerm === 'function') {
                window.determineCurrentTerm();
            }
            
            // 完整更新场景
            if (typeof window.updateScene === 'function') {
                window.updateScene();
            } else {
                // 如果updateScene不可用，至少更新UI
                updateUI();
            }
        }
    });
    
    // 播放/暂停按钮事件 - 修复响应问题
    playPauseButton.addEventListener('click', () => {
        // 确保用户不在交互状态
        if (timeSlider.dataset.userInteracting === 'true') {
            timeSlider.dataset.userInteracting = 'false';
        }
        
        // 切换播放状态
        setPlaying(!isPlaying);
        playPauseButton.textContent = isPlaying ? '⏸️' : '▶️';
    });
    
    // 重置按钮事件 - 修复响应问题
    resetButton.addEventListener('click', () => {
        // 确保用户不在交互状态
        if (timeSlider.dataset.userInteracting === 'true') {
            timeSlider.dataset.userInteracting = 'false';
        }
        
        // 直接更新当前天数到春分（80天）
        updateCurrentDay(80);
        timeSlider.value = 80;
        
        // 确定当前节气并更新场景
        if (typeof determineCurrentTerm === 'function') {
            determineCurrentTerm();
        }
        if (typeof updateScene === 'function') {
            updateScene();
        } else {
            updateUI();
        }
        
        // 确保开始运动
        setPlaying(true);
        playPauseButton.textContent = '⏸️';
    });

    // 确保时间轴标记在任何状态下都可以点击
    const timelineMarkersContainer = document.getElementById('timelineMarkers');
    if (timelineMarkersContainer) {
        // 修改标记容器的pointer-events属性，使其始终可以接收鼠标事件
        timelineMarkersContainer.style.pointerEvents = 'auto';
    }
}

// 初始化UI
export function initUI() {
    createTimelineMarkers(); // 添加创建节气标记的调用
    bindEvents();
    updateUI();
}

// 在时间进度条上创建节气标记
function createTimelineMarkers() {
    const timelineMarkersContainer = document.getElementById('timelineMarkers');
    const sliderContainer = document.querySelector('.slider-timeline-container');
    const sliderWidth = sliderContainer.clientWidth;
    
    // 清空现有标记
    timelineMarkersContainer.innerHTML = '';
    
    // 确保标记容器可以接收鼠标事件
    timelineMarkersContainer.style.pointerEvents = 'auto';
    
    // 创建二十四节气标记
    solarTermsData.forEach(term => {
        // 计算标记的位置百分比
        const position = (term.day / 365) * 100;
        
        // 创建标记元素
        const marker = document.createElement('div');
        marker.className = 'timeline-marker';
        marker.style.left = `${position}%`;
        marker.style.pointerEvents = 'auto'; // 确保标记可点击
        marker.dataset.day = term.day; // 保存天数信息
        
        // 根据节气所属季节添加对应的类名
        if (["立春", "雨水", "惊蛰", "春分", "清明", "谷雨"].includes(term.name)) {
            marker.classList.add('spring');
        } else if (["立夏", "小满", "芒种", "夏至", "小暑", "大暑"].includes(term.name)) {
            marker.classList.add('summer');
        } else if (["立秋", "处暑", "白露", "秋分", "寒露", "霜降"].includes(term.name)) {
            marker.classList.add('autumn');
        } else {
            marker.classList.add('winter');
        }
        
        // 保留特殊节气的类，但视觉效果与普通节气一致
        if (["春分", "夏至", "秋分", "冬至", "立春", "立夏", "立秋", "立冬"].includes(term.name)) {
            marker.classList.add('special');
        }
        
        // 添加工具提示
        const tooltip = document.createElement('div');
        tooltip.className = 'timeline-marker-tooltip';
        tooltip.textContent = term.name;
        marker.appendChild(tooltip);
        
        // 添加下方文字标签，将两个字符垂直排列
        const label = document.createElement('div');
        label.className = 'timeline-label';
        
        // 将节气名称拆分为单个字符并垂直排列
        const firstChar = document.createElement('span');
        firstChar.textContent = term.name.charAt(0);
        const secondChar = document.createElement('span');
        secondChar.textContent = term.name.charAt(1);
        
        label.appendChild(firstChar);
        label.appendChild(secondChar);
        
        marker.appendChild(label);
        
        // 添加点击事件：点击标记时将滑块移动到对应位置
        marker.addEventListener('click', (e) => {
            e.stopPropagation(); // 防止事件冒泡
            const day = term.day;
            
            // 更新时间滑块
            const timeSlider = document.getElementById('timeSlider');
            timeSlider.value = day;
            
            // 直接更新当前天数，不使用动画过渡
            updateCurrentDay(day);
            
            // 更新节气信息和场景
            if (typeof determineCurrentTerm === 'function') {
                determineCurrentTerm();
            }
            if (typeof updateScene === 'function') {
                updateScene();
            } else {
                updateUI();
            }
            
            // 显示节气信息提示
            showTermInfo(day);
        });
        
        // 将标记添加到容器中
        timelineMarkersContainer.appendChild(marker);
    });
}

// 窗口调整时更新标记
window.addEventListener('resize', () => {
    // 延迟执行以确保获取到正确的容器宽度
    setTimeout(createTimelineMarkers, 100);
}); 