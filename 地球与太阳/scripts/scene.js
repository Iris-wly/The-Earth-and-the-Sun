/**
 * Three.js 场景初始化和基础设置
 */

import * as THREE from './lib/three.module.min.js';
import { solarTermsData } from './data.js';

// 全局变量
export let scene, camera, renderer;
export let orbit;
export let solarTermMarkerObjects = [];
export let eclipticPlane; // 黄道平面对象

// 季节标记物体
let seasonMarkerObjects = [];
let seasonMarkers = [];

// 场景初始化
export function initScene() {
    // 创建场景
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x000000, 100, 1000);
    
    // 创建相机
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
    camera.position.set(80, 50, 80);
    camera.lookAt(0, 0, 0);
    
    // 创建渲染器 - 启用高质量渲染和阴影
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 1);
    
    // 增强阴影质量
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    
    // 使用兼容旧版本three.js的设置
    if (typeof THREE.LinearEncoding !== 'undefined') {
        // 旧版本THREE.js（r125及以前）
        renderer.gammaOutput = true;
        renderer.gammaFactor = 2.2;
    } else {
        // 新版本THREE.js
        // 启用物理正确的光照
        renderer.physicallyCorrectLights = true;
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.0;
    }
    
    document.getElementById('container').appendChild(renderer.domElement);
}

// 创建星空背景
export function createStars() {
    const starGeometry = new THREE.BufferGeometry();
    const starMaterial = new THREE.PointsMaterial({ 
        color: 0xffffff, 
        size: 1,
        transparent: true,
        opacity: 0.8
    });
    
    const starVertices = [];
    for (let i = 0; i < 15000; i++) {
        const x = (Math.random() - 0.5) * 2000;
        const y = (Math.random() - 0.5) * 2000;
        const z = (Math.random() - 0.5) * 2000;
        starVertices.push(x, y, z);
    }
    
    starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);
}

// 全局光照变量
export let sunLight;

// 创建光源
export function createLights() {
    // 太阳光 - 增强强度和阴影效果
    sunLight = new THREE.DirectionalLight(0xffffff, 2.0);
    sunLight.position.set(0, 0, 0);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 4096;
    sunLight.shadow.mapSize.height = 4096;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 500;
    sunLight.shadow.camera.left = -50;
    sunLight.shadow.camera.right = 50;
    sunLight.shadow.camera.top = 50;
    sunLight.shadow.camera.bottom = -50;
    sunLight.shadow.bias = -0.0001;
    scene.add(sunLight);
    
    // 添加一点额外的光照以照亮背面
    const backLight = new THREE.DirectionalLight(0x333333, 0.5);
    backLight.position.set(0, 0, 0);
    backLight.target.position.set(-1, 0, 0);
    scene.add(backLight);
    scene.add(backLight.target);
    
    // 环境光 - 降低亮度以增强昼夜对比效果
    const ambientLight = new THREE.AmbientLight(0x151515, 0.1);
    scene.add(ambientLight);
}

// 创建轨道
export function createOrbit() {
    // 椭圆轨道参数
    const a = 50;  // 长半轴
    const b = 42;  // 短半轴
    const c = Math.sqrt(a*a - b*b);  // 焦距的一半
    
    // 使用曲线创建椭圆轨道
    // 中心点偏移-c，使太阳位于右侧焦点上
    // 这样北半球冬季时（近日点）地球会更接近太阳
    const curve = new THREE.EllipseCurve(
        -c, 0,                       // 中心点（偏移焦距）
        a, b,                       // x半径, y半径 (椭圆形: 长半轴50，短半轴42)
        0, 2 * Math.PI,             // 开始角度, 结束角度
        false,                      // 顺时针方向
        0                           // 旋转角度
    );
    
    const points = curve.getPoints(128);
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    
    // 创建红色轨道线
    const orbitMaterial = new THREE.LineBasicMaterial({ 
        color: 0x993333,  // 更柔和的红色
        transparent: true,
        opacity: 0.6,
        linewidth: 2
    });
    
    orbit = new THREE.Line(geometry, orbitMaterial);
    orbit.rotation.x = -Math.PI / 2; // 使轨道水平
    scene.add(orbit);
    
    // 季节标记对象初始化为空数组
    seasonMarkerObjects = [];
    
    // 添加所有二十四节气标记点
    createAllSolarTermMarkers();
}

// 创建所有二十四节气标记点
function createAllSolarTermMarkers() {
    solarTermMarkerObjects = [];
    
    // 椭圆轨道参数
    const a = 50;  // 长半轴
    const b = 42;  // 短半轴
    const c = Math.sqrt(a*a - b*b);  // 焦距的一半
    
    // 遍历所有节气数据
    solarTermsData.forEach(term => {
        // 计算角度：一年360度，按天数比例计算
        const angle = (term.day / 365) * Math.PI * 2;
        
        // 计算位置（使用椭圆方程，太阳位于右侧焦点）
        const x = -c + a * Math.cos(angle);
        const z = b * Math.sin(angle);
        
        // 优化颜色方案，使用更柔和的色调
        let color;
        if (["立春", "雨水", "惊蛰", "春分", "清明", "谷雨"].includes(term.name)) {
            color = 0x66cc66; // 春季节气淡绿色
        } else if (["立夏","小满", "芒种", "夏至", "小暑", "大暑"].includes(term.name)) {
            color = 0xcc6666; // 夏季节气淡红色
        } else if (["立秋", "处暑", "白露", "秋分", "寒露", "霜降"].includes(term.name)) {
            color = 0xddaa44; // 秋季节气淡黄色
        } else {
            color = 0x6699cc; // 冬季节气淡蓝色
        }
        
        // 创建统一大小的标记点，所有节气标记点使用相同半径0.8
        const markerGeometry = new THREE.SphereGeometry(0.8, 16, 16);
        const markerMaterial = new THREE.MeshBasicMaterial({ color: color });
        const markerMesh = new THREE.Mesh(markerGeometry, markerMaterial);
        
        // 将点位放在轨道上
        markerMesh.position.set(x, 0, z);
        scene.add(markerMesh);
        
        // 保存节气标记信息
        solarTermMarkerObjects.push({
            mesh: markerMesh,
            name: term.name,
            angle: angle,
            day: term.day,
            color: color
        });
        
        // 创建HTML标签元素（默认隐藏，仅在俯视图中显示）
        createSolarTermLabel(term.name, color);
    });
}

// 创建节气标签HTML元素
function createSolarTermLabel(name, color) {
    // 检查标签是否已存在
    if (document.getElementById(`term-label-${name}`)) {
        return;
    }
    
    // 创建标签元素
    const label = document.createElement('div');
    label.id = `term-label-${name}`;
    label.className = 'term-label';
    label.textContent = name;
    
    // 根据季节设置边框颜色，但文字保持明亮
    let borderColor = `#${color.toString(16).padStart(6, '0')}`;
    label.style.borderColor = borderColor;
    label.style.display = 'none'; // 默认隐藏
    
    // 将标签添加到DOM
    const termLabelsContainer = document.getElementById('termLabels');
    termLabelsContainer.appendChild(label);
}

// 创建黄道平面
export function createEclipticPlane() {
    // 椭圆轨道参数
    const a = 50;  // 长半轴
    const b = 42;  // 短半轴
    const c = Math.sqrt(a*a - b*b);  // 焦距的一半
    
    // 创建黄道平面（一个大的圆盘）
    const radius = Math.max(a, b) * 1.2; // 比轨道稍大的半径
    const segments = 64;
    
    const geometry = new THREE.CircleGeometry(radius, segments);
    
    // 创建网格纹理以便更好地可视化平面
    const gridTexture = createGridTexture();
    
    const material = new THREE.MeshBasicMaterial({
        color: 0xffcc00,
        transparent: true,
        opacity: 0.15,
        side: THREE.DoubleSide,
        map: gridTexture
    });
    
    eclipticPlane = new THREE.Mesh(geometry, material);
    
    // 使平面与地球公转轨道在同一平面上
    eclipticPlane.rotation.x = -Math.PI / 2;
    
    // 偏移以匹配公转轨道
    eclipticPlane.position.x = -c;
    
    // 添加边缘线以更清晰地显示黄道平面边界
    const edgePoints = [];
    for (let i = 0; i <= segments; i++) {
        const angle = (i / segments) * Math.PI * 2;
        const x = radius * Math.cos(angle);
        const y = radius * Math.sin(angle);
        edgePoints.push(new THREE.Vector3(x, y, 0));
    }
    
    const edgeGeometry = new THREE.BufferGeometry().setFromPoints(edgePoints);
    const edgeMaterial = new THREE.LineBasicMaterial({
        color: 0xffcc00,
        transparent: true,
        opacity: 0.5,
        linewidth: 1
    });
    
    const edge = new THREE.LineLoop(edgeGeometry, edgeMaterial);
    edge.rotation.x = -Math.PI / 2;
    edge.position.x = -c;
    
    // 添加标签
    const label = document.createElement('div');
    label.className = 'ecliptic-label';
    label.textContent = '黄道平面';
    label.style.position = 'absolute';
    label.style.color = '#ffcc00';
    label.style.padding = '2px 6px';
    label.style.backgroundColor = 'rgba(0,0,0,0.5)';
    label.style.borderRadius = '4px';
    label.style.fontSize = '12px';
    label.style.fontWeight = 'bold';
    label.style.pointerEvents = 'none';
    document.getElementById('container').appendChild(label);
    
    // 存储标签引用，便于后续更新位置
    eclipticPlane.userData = { label: label };
    
    scene.add(eclipticPlane);
    scene.add(edge);
}

// 创建网格纹理以便更好地可视化黄道平面
function createGridTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    
    // 填充透明背景
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 绘制网格
    ctx.strokeStyle = 'rgba(255,204,0,0.3)';
    ctx.lineWidth = 1;
    
    // 绘制同心圆
    const circles = 8;
    for (let i = 1; i <= circles; i++) {
        const radius = (canvas.width / 2) * (i / circles);
        ctx.beginPath();
        ctx.arc(canvas.width / 2, canvas.height / 2, radius, 0, Math.PI * 2);
        ctx.stroke();
    }
    
    // 绘制径向线
    const radials = 12;
    for (let i = 0; i < radials; i++) {
        const angle = (i / radials) * Math.PI * 2;
        const x = canvas.width / 2 + Math.cos(angle) * canvas.width / 2;
        const y = canvas.height / 2 + Math.sin(angle) * canvas.height / 2;
        
        ctx.beginPath();
        ctx.moveTo(canvas.width / 2, canvas.height / 2);
        ctx.lineTo(x, y);
        ctx.stroke();
    }
    
    // 创建纹理
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
}

// 更新黄道平面标签位置
export function updateEclipticLabel() {
    if (!eclipticPlane || !eclipticPlane.userData.label) return;
    
    // 获取黄道平面的屏幕位置
    const label = eclipticPlane.userData.label;
    const position = new THREE.Vector3(0, 0, 0);
    position.copy(eclipticPlane.position);
    
    // 添加偏移，使标签位于平面边缘
    position.z += 40;
    
    const vector = position.project(camera);
    
    // 转换为CSS位置
    const x = (vector.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-(vector.y) * 0.5 + 0.5) * window.innerHeight;
    
    // 检查是否在视口内
    if (x > 0 && x < window.innerWidth && y > 0 && y < window.innerHeight) {
        label.style.display = 'block';
        label.style.left = `${x}px`;
        label.style.top = `${y}px`;
    } else {
        label.style.display = 'none';
    }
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
    // 不再更新季节标签，因为我们已经删除了季节标记
    // 直接调用更新节气标签的函数
    updateSolarTermLabels();
}

// 更新所有节气标签位置
export function updateSolarTermLabels() {
    if (!solarTermMarkerObjects || solarTermMarkerObjects.length === 0) return;
    
    // 遍历所有节气标记，更新对应HTML标签的位置
    solarTermMarkerObjects.forEach(marker => {
        const labelElement = document.getElementById(`term-label-${marker.name}`);
        if (labelElement) {
            // 将3D位置转换为屏幕坐标
            const position = marker.mesh.position.clone();
            const vector = position.project(camera);
            
            // 转换为CSS位置
            const x = (vector.x * 0.5 + 0.5) * window.innerWidth;
            const y = (-(vector.y) * 0.5 + 0.5) * window.innerHeight;
            
            // 确保标签在可见范围内且在相机前方
            const behind = vector.z > 1;
            if (x > 0 && x < window.innerWidth && y > 0 && y < window.innerHeight && !behind) {
                // 计算径向偏移（从中心向外偏移）
                const centerX = window.innerWidth / 2;
                const centerY = window.innerHeight / 2;
                const dx = x - centerX;
                const dy = y - centerY;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                // 计算单位向量
                const unitX = distance > 0 ? dx / distance : 0;
                const unitY = distance > 0 ? dy / distance : 0;
                
                // 应用径向偏移
                const offsetDistance = 35; // 偏移距离
                const offsetX = unitX * offsetDistance;
                const offsetY = unitY * offsetDistance;
                
                // 应用位置
                labelElement.style.left = `${x + offsetX}px`;
                labelElement.style.top = `${y + offsetY}px`;
                
                // 计算距离相机的距离，用于调整大小和透明度
                const distance3D = camera.position.distanceTo(marker.mesh.position);
                const scale = Math.max(0.5, Math.min(1.2, 1.5 - (distance3D / 100)));
                const opacity = Math.max(0.3, Math.min(1.0, 1.2 - (distance3D / 150)));
                
                // 应用缩放和透明度效果
                labelElement.style.transform = `translate(-50%, -50%) scale(${scale})`;
                labelElement.style.opacity = opacity;
                
                labelElement.style.display = 'block';
            } else {
                labelElement.style.display = 'none';
            }
        }
    });
} 

// 将updateSolarTermLabels函数添加到全局范围
window.updateSolarTermLabels = updateSolarTermLabels; 