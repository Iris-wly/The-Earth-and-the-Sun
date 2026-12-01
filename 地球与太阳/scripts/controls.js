/**
 * 相机和控制功能
 */

import * as THREE from './lib/three.module.min.js';
import { OrbitControls } from './lib/OrbitControls.js';
import * as TWEEN from './lib/tween.module.js';
import { camera, renderer } from './scene.js';
import { updateCurrentDay, isPlaying, setPlaying, currentDay } from './data.js';
import { animateEarthToPosition } from './ui.js';

// 轨道控制器
export let controls;

// 键盘控制状态
const keyState = {
    w: false,
    s: false,
    a: false,
    d: false
};

// 相机移动速度
const cameraSpeed = 1.0;

// 预设视角
const cameraViews = {
    default: { position: { x: 80, y: 50, z: 80 }, target: { x: 0, y: 0, z: 0 } },
    topView: { position: { x: 0, y: 150, z: 0 }, target: { x: 0, y: 0, z: 0 } }
};

// 当前是否处于俯视视角
let isTopView = false;

// 添加轨道控制器
export function addCameraControls() {
    // 创建轨道控制器
    controls = new OrbitControls(camera, renderer.domElement);
    
    // 配置控制器
    controls.enableDamping = true;      // 启用阻尼效果
    controls.dampingFactor = 0.1;       // 阻尼系数
    controls.rotateSpeed = 0.7;         // 旋转速度
    controls.zoomSpeed = 1.2;           // 缩放速度
    controls.panSpeed = 0.8;            // 平移速度
    controls.minDistance = 20;          // 最小距离限制
    controls.maxDistance = 300;         // 最大距离限制
    controls.screenSpacePanning = true; // 启用屏幕空间平移
    
    // 添加事件监听器以在控制器更新时触发标签位置更新
    controls.addEventListener('change', () => {
        // 控制器变化时更新标签位置
        if (typeof updateSeasonLabels === 'function') {
            updateSeasonLabels();
        }
    });
    
    // 添加辅助方法，用于手势控制
    addControlsHelperMethods();
    
    // 添加键盘WSAD移动控制
    setupKeyboardMovement();
    
    // 添加提示信息
    addControlsHint();
}

// 为OrbitControls添加辅助方法，用于手势控制
function addControlsHelperMethods() {
    // 确保controls存在
    if (!controls) return;
    
    // 添加旋转辅助方法
    if (typeof controls.rotateLeft !== 'function') {
        controls.rotateLeft = function(angle) {
            this._spherical = this._spherical || new THREE.Spherical();
            this._spherical.setFromVector3(this.object.position.clone().sub(this.target));
            this._spherical.theta -= angle;
            const newPosition = new THREE.Vector3().setFromSpherical(this._spherical).add(this.target);
            this.object.position.copy(newPosition);
            this.object.lookAt(this.target);
            this.dispatchEvent({ type: 'change' });
        };
    }
    
    if (typeof controls.rotateUp !== 'function') {
        controls.rotateUp = function(angle) {
            this._spherical = this._spherical || new THREE.Spherical();
            this._spherical.setFromVector3(this.object.position.clone().sub(this.target));
            this._spherical.phi = Math.max(0.01, Math.min(Math.PI - 0.01, this._spherical.phi - angle));
            const newPosition = new THREE.Vector3().setFromSpherical(this._spherical).add(this.target);
            this.object.position.copy(newPosition);
            this.object.lookAt(this.target);
            this.dispatchEvent({ type: 'change' });
        };
    }
    
    // 添加平移辅助方法
    if (typeof controls.panLeft !== 'function') {
        controls.panLeft = function(distance) {
            const objectMatrix = this.object.matrix;
            const vector = new THREE.Vector3();
            vector.setFromMatrixColumn(objectMatrix, 0); // 获取矩阵第一列
            vector.multiplyScalar(-distance);
            this.object.position.add(vector);
            this.target.add(vector);
            this.dispatchEvent({ type: 'change' });
        };
    }
    
    if (typeof controls.panUp !== 'function') {
        controls.panUp = function(distance) {
            const objectMatrix = this.object.matrix;
            const vector = new THREE.Vector3();
            if (this.screenSpacePanning) {
                vector.setFromMatrixColumn(objectMatrix, 1); // 获取矩阵第二列
            } else {
                vector.setFromMatrixColumn(objectMatrix, 0); // 获取矩阵第一列
                vector.crossVectors(this.object.up, vector); // 垂直向上
            }
            vector.multiplyScalar(distance);
            this.object.position.add(vector);
            this.target.add(vector);
            this.dispatchEvent({ type: 'change' });
        };
    }
    
    // 添加缩放辅助方法
    if (typeof controls.dollyIn !== 'function') {
        controls.dollyIn = function(dollyScale) {
            const zoomFactor = Math.pow(0.95, this.zoomSpeed);
            const scale = Math.max(0.01, Math.min(10, dollyScale * zoomFactor));
            
            // 计算到目标点的距离向量
            const offset = new THREE.Vector3().subVectors(this.object.position, this.target);
            
            // 缩放距离向量
            offset.multiplyScalar(scale);
            
            // 应用新位置
            this.object.position.copy(this.target).add(offset);
            
            this.dispatchEvent({ type: 'change' });
        };
    }
    
    if (typeof controls.dollyOut !== 'function') {
        controls.dollyOut = function(dollyScale) {
            const zoomFactor = Math.pow(0.95, this.zoomSpeed);
            const scale = Math.max(0.01, Math.min(10, 1.0 / (dollyScale * zoomFactor)));
            
            // 计算到目标点的距离向量
            const offset = new THREE.Vector3().subVectors(this.object.position, this.target);
            
            // 缩放距离向量
            offset.multiplyScalar(scale);
            
            // 应用新位置
            this.object.position.copy(this.target).add(offset);
            
            this.dispatchEvent({ type: 'change' });
        };
    }
}

// 平滑过渡到目标视角
export function animateCameraTransition(targetView) {
    // 保存当前相机位置和目标点
    const startPos = {
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z
    };
    
    const startTarget = new THREE.Vector3();
    controls.target.clone(startTarget);
    
    // 使用TWEEN库进行平滑过渡动画
    const duration = 1000; // 动画持续时间（毫秒）
    
    // 相机位置动画
    new TWEEN.Tween(startPos)
        .to(targetView.position, duration)
        .easing(TWEEN.Easing.Cubic.InOut)
        .onUpdate(function() {
            camera.position.set(this.x, this.y, this.z);
        })
        .start();
    
    // 相机目标点动画
    new TWEEN.Tween(startTarget)
        .to(targetView.target, duration)
        .easing(TWEEN.Easing.Cubic.InOut)
        .onUpdate(function() {
            controls.target.set(this.x, this.y, this.z);
        })
        .start();
}

// 设置键盘WSAD移动控制
function setupKeyboardMovement() {
    // 键盘按下事件
    document.addEventListener('keydown', (e) => {
        switch(e.key.toLowerCase()) {
            case 'w':
                keyState.w = true;
                break;
            case 's':
                keyState.s = true;
                break;
            case 'a':
                keyState.a = true;
                break;
            case 'd':
                keyState.d = true;
                break;
        }
    });
    
    // 键盘松开事件
    document.addEventListener('keyup', (e) => {
        switch(e.key.toLowerCase()) {
            case 'w':
                keyState.w = false;
                break;
            case 's':
                keyState.s = false;
                break;
            case 'a':
                keyState.a = false;
                break;
            case 'd':
                keyState.d = false;
                break;
        }
    });
}

// 添加操作提示
function addControlsHint() {
    const container = document.getElementById('container');
    
    // 创建提示元素
    const hint = document.createElement('div');
    hint.id = 'controlsHint';
    hint.className = 'controls-hint';
    hint.innerHTML = `
        <div class="hint-content">
            <h4>操作提示</h4>
            <p>鼠标拖动：旋转视角</p>
            <p>鼠标滚轮：缩放视图</p>
            <p>W/S/A/D：前/后/左/右移动</p>
            <p>空格键：暂停/继续</p>
        </div>
    `;
    
    // 将提示添加到容器
    container.appendChild(hint);
    
    // 5秒后自动隐藏提示
    setTimeout(() => {
        hint.style.opacity = '0';
        setTimeout(() => {
            hint.style.display = 'none';
        }, 1000);
    }, 5000);
}

// 处理键盘WSAD移动
export function updateCameraPosition() {
    if (!controls) return;
    
    // 获取相机方向
    const cameraDirection = new THREE.Vector3();
    camera.getWorldDirection(cameraDirection);
    
    // 计算相机前方向（水平面上）
    const forward = new THREE.Vector3(cameraDirection.x, 0, cameraDirection.z).normalize();
    
    // 计算右方向（前方向的垂直方向），注意这里是正确的叉乘方向
    const right = new THREE.Vector3();
    right.crossVectors(new THREE.Vector3(0, 1, 0), forward).normalize();
    right.multiplyScalar(-1); // 反转方向以确保与屏幕坐标系一致
    
    // 根据按键状态移动相机和目标点
    const moveDistance = cameraSpeed;
    
    // 移动向量
    const moveVector = new THREE.Vector3(0, 0, 0);
    
    if (keyState.w) {
        moveVector.add(forward.clone().multiplyScalar(moveDistance));
    }
    if (keyState.s) {
        moveVector.add(forward.clone().multiplyScalar(-moveDistance));
    }
    if (keyState.a) {
        // 向左移动（屏幕坐标系）
        moveVector.add(right.clone().multiplyScalar(-moveDistance));
    }
    if (keyState.d) {
        // 向右移动（屏幕坐标系）
        moveVector.add(right.clone().multiplyScalar(moveDistance));
    }
    
    // 应用移动
    if (moveVector.length() > 0) {
        camera.position.add(moveVector);
        controls.target.add(moveVector);
        controls.update();
    }
}

// 键盘控制功能
export function addKeyboardControls() {
    document.addEventListener('keydown', (e) => {
        switch(e.key) {
            case ' ':
                setPlaying(!isPlaying);
                document.getElementById('playPause').textContent = isPlaying ? '⏸️' : '▶️';
                break;
            case 'ArrowLeft':
                const prevDay = Math.max(0, currentDay - 5);
                if (typeof animateEarthToPosition === 'function') {
                    // 暂停播放
                    setPlaying(false);
                    document.getElementById('playPause').textContent = '▶️';
                    // 使用动画过渡
                    animateEarthToPosition(prevDay);
                } else {
                    updateCurrentDay(prevDay);
                    document.getElementById('timeSlider').value = Math.round(prevDay);
                    if (typeof updateScene === 'function') updateScene();
                }
                break;
            case 'ArrowRight':
                const nextDay = Math.min(365, currentDay + 5);
                if (typeof animateEarthToPosition === 'function') {
                    // 暂停播放
                    setPlaying(false);
                    document.getElementById('playPause').textContent = '▶️';
                    // 使用动画过渡
                    animateEarthToPosition(nextDay);
                } else {
                    updateCurrentDay(nextDay);
                    document.getElementById('timeSlider').value = Math.round(nextDay);
                    if (typeof updateScene === 'function') updateScene();
                }
                break;
            case 'r':
                // 重置到第80天（春分），与重置按钮保持一致
                if (typeof animateEarthToPosition === 'function') {
                    animateEarthToPosition(80);
                } else {
                    updateCurrentDay(80);
                    document.getElementById('timeSlider').value = 80;
                    if (typeof updateScene === 'function') updateScene();
                }
                // 确保开始运动
                setPlaying(true);
                document.getElementById('playPause').textContent = '⏸️';
                break;
        }
    });
} 