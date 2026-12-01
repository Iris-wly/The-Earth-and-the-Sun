/**
 * 太阳相关功能
 */

import * as THREE from './lib/three.module.min.js';
import { scene } from './scene.js';
import { gridLines } from './earth.js';
import { currentDay, currentTerm } from './data.js';

// 太阳对象变量
export let sun, sunLight, sunGroup;

// 创建太阳
export function createSun() {
    // 创建太阳组
    sunGroup = new THREE.Group();
    
    // 使用纹理加载器
    const textureLoader = new THREE.TextureLoader();
    
    // 加载太阳纹理
    const sunTexture = textureLoader.load('sun_cor.jfif');
    
    // 创建太阳本体
    const sunGeometry = new THREE.SphereGeometry(10, 64, 64);
    
    // 使用MeshBasicMaterial代替MeshPhongMaterial，确保太阳始终明亮不受光照影响
    const sunMaterial = new THREE.MeshBasicMaterial({
        map: sunTexture,
        color: 0xffcc00,  // 明亮的黄色
    });
    
    sun = new THREE.Mesh(sunGeometry, sunMaterial);
    sun.position.set(0, 0, 0);
    
    // 将对象添加到太阳组
    sunGroup.add(sun);
    
    // 将太阳组添加到场景
    scene.add(sunGroup);
}

// 更新太阳直射点可视化
export function updateSunPosition() {
    if (!currentTerm) return;
    
    // 计算太阳直射纬度（黄赤交角为23.433°）
    const angle = (currentDay / 365) * Math.PI * 2;
    // 修正角度偏移，让太阳在夏至（6月21日前后，第172天）时直射北回归线
    const sunLat = 23.433 * Math.sin(angle - Math.PI / 2);
    const sunLatRad = THREE.MathUtils.degToRad(sunLat);
    
    // 让太阳自转 - 模拟太阳表面活动
    if (sun) {
        // 太阳自转周期约为27天，比地球慢
        sun.rotation.y += 0.0008;
    }
    
    // 更新经纬线颜色以突出显示太阳直射纬线
    gridLines.forEach((line, index) => {
        if (index >= 25 && index < 38) { // 纬线范围
            const latIndex = index - 25;
            const lat = 90 - (latIndex / 12) * 180;
            const difference = Math.abs(lat - sunLat);
            
            if (difference < 5) {
                line.material.color.setHex(0xff4444);
                line.material.opacity = 0.8;
            } else {
                line.material.color.setHex(0x00ffff);
                line.material.opacity = 0.3;
            }
        }
    });
}

// 获取当前太阳高度角
export function getCurrentSunAngle() {
    // 根据当前日期计算太阳高度角
    const angle = (currentDay / 365) * Math.PI * 2;
    const declination = 23.44 * Math.sin(angle - Math.PI / 2);
    const latitude = 40; // 假设北纬40度
    const sunAngle = 90 - Math.abs(latitude - declination);
    return Math.max(0, sunAngle);
} 