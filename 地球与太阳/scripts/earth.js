/**
 * 地球相关功能
 */

import * as THREE from './lib/three.module.min.js';
import { scene, sunLight } from './scene.js';
import { currentDay, currentTerm } from './data.js';

// 地球对象变量
export let earth, earthGroup, orbit, earthAxis;
export let dayNightLines = []; // 存储极昼极夜和直射纬线
export let gridLines = [];

// 创建地球
export function createEarth() {
    earthGroup = new THREE.Group();
    
    // 使用纹理加载器
    const textureLoader = new THREE.TextureLoader();
    
    // 加载地球纹理 - 使用在线CDN资源
    const dayTexture = textureLoader.load('https://cdn.jsdelivr.net/gh/mrdoob/three.js@r125/examples/textures/planets/earth_atmos_2048.jpg');
    const nightTexture = textureLoader.load('https://cdn.jsdelivr.net/gh/mrdoob/three.js@r125/examples/textures/planets/earth_nightmap_2048.jpg');
    const normalMap = textureLoader.load('https://cdn.jsdelivr.net/gh/mrdoob/three.js@r125/examples/textures/planets/earth_normal_2048.jpg');
    const specularMap = textureLoader.load('https://cdn.jsdelivr.net/gh/mrdoob/three.js@r125/examples/textures/planets/earth_specular_2048.jpg');
    
    // 地球球体
    const earthGeometry = new THREE.SphereGeometry(6, 64, 64);
    
    // 创建使用日夜纹理的材质
    const earthMaterial = new THREE.MeshPhongMaterial({ 
        map: dayTexture,
        normalMap: normalMap,
        specularMap: specularMap,
        emissiveMap: nightTexture,
        emissive: new THREE.Color(0x444444),
        emissiveIntensity: 1,
        shininess: 25,
        specular: 0x333333
    });
    
    earth = new THREE.Mesh(earthGeometry, earthMaterial);
    earth.castShadow = true;
    earth.receiveShadow = true;
    
    // 设置地轴倾斜角度为23.433度
    // 初始化地球时先不旋转，在updateEarthPosition中添加轴向倾斜
    earth.rotation.x = 0;
    
    // 添加地轴
    const axisGeometry = new THREE.CylinderGeometry(0.05, 0.05, 16, 8);
    const axisMaterial = new THREE.MeshBasicMaterial({color: 0x00ffff});
    earthAxis = new THREE.Mesh(axisGeometry, axisMaterial);
    // 地轴不需要单独倾斜，将在整个地球组中应用倾斜
    earthGroup.add(earthAxis);
    
    earthGroup.add(earth);
    scene.add(earthGroup);
}

// 创建地球经纬线网格
export function createEarthGrid() {
    const radius = 6.1;
    
    // 经线 (longitude lines)
    for (let i = 0; i <= 24; i++) {
        const phi = (i / 24) * Math.PI * 2;
        const geometry = new THREE.BufferGeometry();
        const points = [];
        
        for (let j = 0; j <= 64; j++) {
            const theta = (j / 64) * Math.PI;
            const x = radius * Math.sin(theta) * Math.cos(phi);
            const y = radius * Math.cos(theta);
            const z = radius * Math.sin(theta) * Math.sin(phi);
            points.push(x, y, z);
        }
        
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
        const material = new THREE.LineBasicMaterial({ 
            color: 0x87ceeb, 
            transparent: true, 
            opacity: 0.5 
        });
        const line = new THREE.Line(geometry, material);
        // 不再单独设置经纬线倾斜，由整个地球组统一设置
        earthGroup.add(line);
        gridLines.push(line);
    }
    
    // 纬线 (latitude lines)
    for (let i = 0; i <= 12; i++) {
        const theta = (i / 12) * Math.PI;
        const y = radius * Math.cos(theta);
        const r = radius * Math.sin(theta);
        
        const geometry = new THREE.BufferGeometry();
        const points = [];
        
        for (let j = 0; j <= 64; j++) {
            const phi = (j / 64) * Math.PI * 2;
            const x = r * Math.cos(phi);
            const z = r * Math.sin(phi);
            points.push(x, y, z);
        }
        
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
        const material = new THREE.LineBasicMaterial({ 
            color: 0x87ceeb, 
            transparent: true, 
            opacity: 0.5 
        });
        const line = new THREE.Line(geometry, material);
        // 不再单独设置经纬线倾斜，由整个地球组统一设置
        earthGroup.add(line);
        gridLines.push(line);
    }
    
    // 特殊纬线 (赤道、回归线、极圈)
    const specialLatitudes = [
        { lat: 0, color: 0xffffff, thickness: 2 }     // 赤道 - 白色
    ];
    
    specialLatitudes.forEach(item => {
        const theta = (90 - item.lat) * Math.PI / 180;
        const y = radius * Math.cos(theta);
        const r = radius * Math.sin(theta);
        
        const geometry = new THREE.BufferGeometry();
        const points = [];
        
        for (let j = 0; j <= 64; j++) {
            const phi = (j / 64) * Math.PI * 2;
            const x = r * Math.cos(phi);
            const z = r * Math.sin(phi);
            points.push(x, y, z);
        }
        
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
        const material = new THREE.LineBasicMaterial({ 
            color: item.color, 
            transparent: true, 
            opacity: 0.9,
            linewidth: item.thickness || 1
        });
        const line = new THREE.Line(geometry, material);
        // 不再单独设置经纬线倾斜，由整个地球组统一设置
        earthGroup.add(line);
    });
    
    // 添加极昼/极夜和直射纬线
    createDayNightLines(radius);
}

// 创建极昼/极夜和直射纬线
function createDayNightLines(radius) {
    // 定义需要的纬线
    const dayNightLatitudes = [
        { name: "北极昼", lat: 66.567, color: 0xffff00 },      // 北极极昼 - 黄色 (90-23.433=66.567)
        { name: "南极昼", lat: -66.567, color: 0xffff00 },     // 南极极昼 - 黄色
        { name: "北极夜", lat: 66.567, color: 0x0000ff },      // 北极极夜 - 蓝色
        { name: "南极夜", lat: -66.567, color: 0x0000ff },     // 南极极夜 - 蓝色
        { name: "北直射", lat: 23.433, color: 0xffb6c1 },      // 北回归线 - 粉色
        { name: "南直射", lat: -23.433, color: 0x00ff00 }      // 南回归线 - 绿色
    ];
    
    dayNightLatitudes.forEach(item => {
        const theta = (90 - item.lat) * Math.PI / 180;
        const y = radius * Math.cos(theta);
        const r = radius * Math.sin(theta);
        
        const geometry = new THREE.BufferGeometry();
        const points = [];
        
        for (let j = 0; j <= 64; j++) {
            const phi = (j / 64) * Math.PI * 2;
            const x = r * Math.cos(phi);
            const z = r * Math.sin(phi);
            points.push(x, y, z);
        }
        
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
        const material = new THREE.LineBasicMaterial({ 
            color: item.color, 
            transparent: true, 
            opacity: 0, // 初始设置为不可见
            linewidth: 2
        });
        const line = new THREE.Line(geometry, material);
        // 不再单独设置经纬线倾斜，由整个地球组统一设置
        line.userData = { name: item.name }; // 存储线的名称
        earthGroup.add(line);
        dayNightLines.push(line);
    });
}

// 更新地球位置和自转
export function updateEarthPosition() {
    // 计算地球在轨道上的位置
    const angle = (currentDay / 365) * Math.PI * 2;
    
    // 椭圆轨道参数
    const a = 50;  // 长半轴
    const b = 42;  // 短半轴
    const c = Math.sqrt(a*a - b*b);  // 焦距的一半
    
    // 使用椭圆方程计算地球位置
    // 使用负角度让地球逆时针公转（从西向东）
    // 太阳位于右侧焦点，使冬至(12月22日左右)对应近日点
    earthGroup.position.x = -c + a * Math.cos(-angle);
    earthGroup.position.z = b * Math.sin(-angle);
    
    // 保持地轴朝向固定方向（北极星方向）- 地轴倾角23.433度
    // 先重置地球组的旋转
    earthGroup.rotation.set(0, 0, 0);
    // 应用23.433度的轴倾角
    earthGroup.rotateX(THREE.MathUtils.degToRad(23.433));
    
    // 地球自转在main.js中的animate函数中处理
    
    // 更新太阳光照方向
    if (sunLight) {
        // 计算从太阳到地球的方向向量
        const dirVector = new THREE.Vector3();
        dirVector.subVectors(earthGroup.position, new THREE.Vector3(0, 0, 0)).normalize();
        
        // 太阳位于原点
        sunLight.position.set(0, 0, 0);
        
        // 设置太阳光方向为从太阳到地球
        sunLight.target.position.copy(earthGroup.position);
        sunLight.target.updateMatrixWorld();
        
        // 更新地球的材质以反映昼夜变化
        // 根据光照方向调整夜间纹理的可见度
        if (earth && earth.material) {
            // 获取当前地球自转角度，用于昼夜纹理的调整
            const rotationY = earth.rotation.y;
            
            // 根据地球与太阳的相对位置调整夜间发光强度
            // 这里的值需要调整以获得最佳效果
            const intensity = 1.0;
            earth.material.emissiveIntensity = intensity;
        }
    }
    
    // 更新极昼极夜和直射纬线的可见性
    updateDayNightLines(angle);
}

// 根据季节更新极昼极夜和直射纬线
function updateDayNightLines(angle) {
    // 确定北半球直射点的纬度（根据太阳黄纬）
    const sunDeclination = 23.433 * Math.sin(angle - Math.PI / 2);
    
    // 更新UI显示
    if (document.getElementById('sun-position')) {
        let positionText = "赤道";
        if (Math.abs(sunDeclination) < 0.5) {
            positionText = "赤道";
        } else if (sunDeclination > 0) {
            // 使用度分格式显示
            const degrees = Math.floor(sunDeclination);
            const minutes = Math.round((sunDeclination - degrees) * 60);
            positionText = `北纬 ${degrees}°${minutes}′`;
        } else if (sunDeclination < 0) {
            // 使用度分格式显示
            const absDeclination = Math.abs(sunDeclination);
            const degrees = Math.floor(absDeclination);
            const minutes = Math.round((absDeclination - degrees) * 60);
            positionText = `南纬 ${degrees}°${minutes}′`;
        }
        document.getElementById('sun-position').textContent = positionText;
    }
    
    dayNightLines.forEach(line => {
        switch(line.userData.name) {
            case "北极昼":
                // 夏至附近北极极昼明显，冬至时不可见
                line.visible = true;
                line.material.opacity = Math.max(0, sunDeclination / 23.433);
                break;
            case "南极昼":
                // 冬至附近南极极昼明显，夏至时不可见
                line.visible = true;
                line.material.opacity = Math.max(0, -sunDeclination / 23.433);
                break;
            case "北极夜":
                // 冬至附近北极极夜明显，夏至时不可见
                line.visible = true;
                line.material.opacity = Math.max(0, -sunDeclination / 23.433);
                break;
            case "南极夜":
                // 夏至附近南极极夜明显，冬至时不可见
                line.visible = true;
                line.material.opacity = Math.max(0, sunDeclination / 23.433);
                break;
            case "北直射":
                // 夏至附近北回归线直射最明显
                line.visible = true;
                line.material.opacity = Math.max(0.1, sunDeclination / 23.433);
                break;
            case "南直射":
                // 冬至附近南回归线直射最明显
                line.visible = true;
                line.material.opacity = Math.max(0.1, -sunDeclination / 23.433);
                break;
        }
    });
    
    // 更新直射点说明文本
    updateSunDeclinationDescription(sunDeclination);
}

// 更新太阳直射点描述文本
function updateSunDeclinationDescription(sunDeclination) {
    const termDescriptionElement = document.getElementById('term-description');
    if (!termDescriptionElement) return;
    
    // 根据直射点位置显示不同的描述
    let description = "";
    
    // 确定季节
    if (sunDeclination > 20) {
        // 夏至附近
        description = "夏至前后，太阳直射北回归线(23°26′N)，北极圈内出现极昼现象，南极圈内出现极夜现象。北半球白昼时间最长。";
    } else if (sunDeclination > 10) {
        // 接近夏至
        description = "太阳直射点向北回归线移动，北半球昼长夜短，南半球昼短夜长。北极区域日照时间增加。";
    } else if (sunDeclination > -10) {
        // 春分或秋分附近
        if (currentDay < 180) {
            description = "春分前后，太阳直射赤道，全球昼夜平分。之后太阳直射点逐渐北移，北半球开始进入春季。";
        } else {
            description = "秋分前后，太阳直射赤道，全球昼夜平分。之后太阳直射点逐渐南移，北半球开始进入秋季。";
        }
    } else if (sunDeclination > -20) {
        // 接近冬至
        description = "太阳直射点向南回归线移动，北半球昼短夜长，南半球昼长夜短。南极区域日照时间增加。";
    } else {
        // 冬至附近
        description = "冬至前后，太阳直射南回归线(23°26′S)，南极圈内出现极昼现象，北极圈内出现极夜现象。北半球白昼时间最短。";
    }
    
    // 显示极昼极夜的动态变化
    const polarInfo = `<br><br>当前太阳直射: ${sunDeclination.toFixed(1)}°`;
    
    // 确保currentTerm存在再访问其属性
    let termDescription = currentTerm && currentTerm.description ? currentTerm.description : "";
    termDescriptionElement.innerHTML = termDescription + polarInfo + "<br><br>" + description;
} 