/**
 * 图表绘制功能
 */

import { currentDay } from './data.js';

// 初始化图表
export function initChart() {
    const canvas = document.getElementById('angleChart');
    const ctx = canvas.getContext('2d');
    
    // 设置画布大小
    canvas.width = 400;
    canvas.height = 200;
    
    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 背景色
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 绘制坐标轴
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    
    // 绘制x轴（时间轴）
    const xAxis = canvas.height / 2;  // x轴位于画布中央
    ctx.beginPath();
    ctx.moveTo(30, xAxis);
    ctx.lineTo(canvas.width - 10, xAxis);
    ctx.stroke();
    
    // 绘制刻度线
    // 北回归线 23°26'N
    const northTropicY = xAxis - 60;
    ctx.beginPath();
    ctx.setLineDash([5, 3]); // 虚线
    ctx.moveTo(30, northTropicY);
    ctx.lineTo(canvas.width - 10, northTropicY);
    ctx.stroke();
    
    // 赤道 0°
    ctx.beginPath();
    ctx.moveTo(30, xAxis);
    ctx.lineTo(canvas.width - 10, xAxis);
    ctx.stroke();
    
    // 南回归线 23°26'S
    const southTropicY = xAxis + 60;
    ctx.beginPath();
    ctx.moveTo(30, southTropicY);
    ctx.lineTo(canvas.width - 10, southTropicY);
    ctx.stroke();
    
    ctx.setLineDash([]); // 恢复实线
    
    // 添加文本标签
    ctx.fillStyle = '#000';
    ctx.font = '12px Arial';
    ctx.textAlign = 'right';
    ctx.fillText('23°26\'N', 25, northTropicY + 5);
    ctx.fillText('0°', 25, xAxis + 5);
    ctx.fillText('23°26\'S', 25, southTropicY + 5);
    
    // 添加季节标记点
    const seasons = [
        { name: '3月21日', x: 50, label: 'a' },
        { name: '6月22日', x: 150, label: 'b' },
        { name: '9月23日', x: 250, label: 'c' },
        { name: '12月22日', x: 350, label: 'd' },
        { name: '3月21日', x: 390, showName: false }
    ];
    
    // 先绘制季节标签
    ctx.textAlign = 'center';
    seasons.forEach(season => {
        if (season.showName !== false) {
            ctx.fillText(season.name, season.x, xAxis + 25);
        }
    });
    
    // 绘制太阳黄纬度曲线
    ctx.beginPath();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    
    // 起点（春分，黄纬0°）
    let startX = seasons[0].x;
    ctx.moveTo(startX, xAxis);
    
    // 控制点和终点参数
    const cp1x = startX + 50;
    const cp1y = northTropicY;
    const cp2x = seasons[1].x - 50;
    const cp2y = northTropicY;
    
    // 夏至点（黄纬23.26°N）
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, seasons[1].x, northTropicY);
    
    // 夏至到秋分
    const cp3x = seasons[1].x + 50;
    const cp3y = northTropicY;
    const cp4x = seasons[2].x - 50;
    const cp4y = xAxis;
    
    // 秋分点（黄纬0°）
    ctx.bezierCurveTo(cp3x, cp3y, cp4x, cp4y, seasons[2].x, xAxis);
    
    // 秋分到冬至
    const cp5x = seasons[2].x + 50;
    const cp5y = xAxis;
    const cp6x = seasons[3].x - 50;
    const cp6y = southTropicY;
    
    // 冬至点（黄纬23.26°S）
    ctx.bezierCurveTo(cp5x, cp5y, cp6x, cp6y, seasons[3].x, southTropicY);
    
    // 冬至到次年春分
    const cp7x = seasons[3].x + 50;
    const cp7y = southTropicY;
    const cp8x = seasons[4].x - 50;
    const cp8y = xAxis;
    
    // 次年春分点（黄纬0°）
    ctx.bezierCurveTo(cp7x, cp7y, cp8x, cp8y, seasons[4].x, xAxis);
    
    ctx.stroke();
    
    // 添加箭头指示方向
    drawArrow(ctx, (seasons[0].x + seasons[1].x) / 2, (xAxis + northTropicY) / 2, Math.PI / 4);
    drawArrow(ctx, (seasons[1].x + seasons[2].x) / 2, (xAxis + northTropicY) / 2, -Math.PI / 4);
    drawArrow(ctx, (seasons[2].x + seasons[3].x) / 2, (xAxis + southTropicY) / 2, -Math.PI / 4);
    drawArrow(ctx, (seasons[3].x + seasons[4].x) / 2, (xAxis + southTropicY) / 2, Math.PI / 4);
    
    // 添加节点标记 (a,b,c,d)
    ctx.fillStyle = '#000';
    ctx.textAlign = 'left';
    ctx.fillText('a', seasons[0].x + 5, xAxis - 10);
    ctx.fillText('b', seasons[1].x + 5, northTropicY - 10);
    ctx.fillText('c', seasons[2].x + 5, xAxis - 10);
    ctx.fillText('d', seasons[3].x + 5, southTropicY + 15);
    ctx.fillText('a', seasons[4].x - 15, xAxis - 10);
}

// 绘制箭头
function drawArrow(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    
    // 绘制箭头
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-10, -5);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fillStyle = '#000';
    ctx.fill();
    
    ctx.restore();
}

// 更新图表
export function updateChart() {
    const canvas = document.getElementById('angleChart');
    const ctx = canvas.getContext('2d');
    
    // 重新绘制图表
    initChart();
    
    // 计算当前日期在图表上的位置
    const dayRatio = currentDay / 365;
    const x = 50 + dayRatio * 340; // 映射到x坐标范围
    
    // 计算当前太阳黄纬
    const angle = (currentDay / 365) * Math.PI * 2;
    const sunDeclination = 23.44 * Math.sin(angle - Math.PI / 2);
    
    // 计算对应的y坐标
    const xAxis = canvas.height / 2;
    const y = xAxis - (sunDeclination / 23.44) * 60;
    
    // 绘制当前位置指示器
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#ff4444';
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // 显示当前黄纬度值
    ctx.fillStyle = '#000';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    
    const latitudeText = sunDeclination >= 0 
        ? `北纬${Math.abs(sunDeclination).toFixed(1)}°` 
        : `南纬${Math.abs(sunDeclination).toFixed(1)}°`;
    
    ctx.fillText(latitudeText, x, y - 15);
}

// 初始化右上角状态小图表
export function initStatusChart() {
    const canvas = document.getElementById('statusChart');
    const ctx = canvas.getContext('2d');
    
    // 设置画布背景
    ctx.fillStyle = '#101020';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 绘制太阳高度角示意图
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2 + 10;
    const radius = 40;
    
    // 绘制地平线
    ctx.beginPath();
    ctx.moveTo(centerX - radius - 20, centerY);
    ctx.lineTo(centerX + radius + 20, centerY);
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // 绘制地平线标签
    ctx.fillStyle = '#aaa';
    ctx.font = '12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('地平线', centerX + radius + 25, centerY + 5);
    
    // 绘制半圆（天空）
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, Math.PI, 0);
    ctx.strokeStyle = '#4477aa';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // 绘制观察者
    ctx.beginPath();
    ctx.arc(centerX, centerY, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    
    // 绘制观察点标签
    ctx.fillStyle = '#aaa';
    ctx.textAlign = 'right';
    ctx.fillText('观察者 (40°N)', centerX - 10, centerY + 15);
    
    // 图示说明
    ctx.fillStyle = '#ddd';
    ctx.textAlign = 'center';
    ctx.font = '11px Arial';
    ctx.fillText('太阳高度角示意图', centerX, 15);
}

// 更新右上角状态小图表
function updateStatusChart(sunAltitude) {
    const canvas = document.getElementById('statusChart');
    const ctx = canvas.getContext('2d');
    
    // 重绘基础图
    initStatusChart();
    
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2 + 10;
    const radius = 40;
    
    // 将太阳高度角转换为弧度（0度在地平线上，90度在天顶）
    const angle = Math.PI - (sunAltitude * Math.PI / 180);
    
    // 计算太阳位置
    const sunX = centerX + radius * Math.cos(angle);
    const sunY = centerY + radius * Math.sin(angle);
    
    // 绘制从观察者到太阳的射线
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(sunX, sunY);
    ctx.strokeStyle = '#ffdd44';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    
    // 绘制角度弧
    ctx.beginPath();
    ctx.arc(centerX, centerY, 15, Math.PI, angle);
    ctx.strokeStyle = '#ffaa44';
    ctx.stroke();
    
    // 绘制角度值
    const angleTextX = centerX + 15 * Math.cos((Math.PI + angle) / 2);
    const angleTextY = centerY + 15 * Math.sin((Math.PI + angle) / 2) - 5;
    ctx.fillStyle = '#ffaa44';
    ctx.textAlign = 'center';
    ctx.font = 'bold 11px Arial';
    ctx.fillText(`${sunAltitude.toFixed(1)}°`, angleTextX, angleTextY);
    
    // 绘制太阳
    const sunRadius = 6;
    // 太阳光晕效果
    const gradient = ctx.createRadialGradient(
        sunX, sunY, 0,
        sunX, sunY, sunRadius * 2
    );
    gradient.addColorStop(0, 'rgba(255, 255, 0, 1)');
    gradient.addColorStop(0.5, 'rgba(255, 200, 0, 0.7)');
    gradient.addColorStop(1, 'rgba(255, 100, 0, 0)');
    
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius * 2, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
    
    // 太阳本体
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
    ctx.fillStyle = '#ffff00';
    ctx.fill();
}

// 初始化太阳高度角轨迹图
function initTrajectoryChart() {
    const canvas = document.getElementById('trajectoryChart');
    const ctx = canvas.getContext('2d');
    
    // 设置画布大小
    canvas.width = 320;
    canvas.height = 200;
    
    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 背景色
    ctx.fillStyle = '#101020';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 定义坐标轴参数
    const padding = 30;
    const width = canvas.width - 2 * padding;
    const height = canvas.height - 2 * padding;
    const xAxis = canvas.height / 2;  // 中心水平线
    
    // 绘制坐标轴边框
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 1;
    ctx.strokeRect(padding, padding, width, height);
    
    // 绘制水平中线（0°）
    ctx.beginPath();
    ctx.setLineDash([5, 3]); // 虚线
    ctx.moveTo(padding, xAxis);
    ctx.lineTo(padding + width, xAxis);
    ctx.strokeStyle = '#666';
    ctx.stroke();
    
    // 绘制北回归线位置（23.26°N）
    const northTropicY = xAxis - 0.4 * height;
    ctx.beginPath();
    ctx.moveTo(padding, northTropicY);
    ctx.lineTo(padding + width, northTropicY);
    ctx.stroke();
    
    // 绘制南回归线位置（23.26°S）
    const southTropicY = xAxis + 0.4 * height;
    ctx.beginPath();
    ctx.moveTo(padding, southTropicY);
    ctx.lineTo(padding + width, southTropicY);
    ctx.stroke();
    
    // 恢复实线
    ctx.setLineDash([]); 
    
    // 添加刻度标签
    ctx.fillStyle = '#aaa';
    ctx.font = '12px Arial';
    ctx.textAlign = 'right';
    ctx.fillText('26°N', padding - 5, padding + 12);
    ctx.fillText('0°', padding - 5, xAxis + 4);
    ctx.fillText('26°S', padding - 5, padding + height - 4);
    
    // 添加主要节气标记
    const mainSeasons = [
        { name: '3月21日', x: padding + 0.15 * width, label: 'a' },
        { name: '6月22日', x: padding + 0.4 * width, label: 'b' },
        { name: '9月23日', x: padding + 0.65 * width, label: 'c' },
        { name: '12月22日', x: padding + 0.9 * width, label: 'd' },
    ];
    
    // 绘制日期标签
    ctx.textAlign = 'center';
    ctx.fillStyle = '#aaa';
    ctx.font = '10px Arial';
    mainSeasons.forEach(season => {
        ctx.fillText(season.name, season.x, padding + height + 15);
    });
    
    // 绘制太阳黄纬度曲线
    ctx.beginPath();
    ctx.moveTo(padding, xAxis); // 起点
    
    // 创建平滑曲线
    // 春分→夏至
    ctx.bezierCurveTo(
        padding + 0.1 * width, northTropicY, 
        padding + 0.2 * width, northTropicY, 
        padding + 0.4 * width, northTropicY
    );
    
    // 夏至→秋分
    ctx.bezierCurveTo(
        padding + 0.6 * width, northTropicY,
        padding + 0.6 * width, xAxis,
        padding + 0.65 * width, xAxis
    );
    
    // 秋分→冬至
    ctx.bezierCurveTo(
        padding + 0.7 * width, xAxis,
        padding + 0.7 * width, southTropicY,
        padding + 0.9 * width, southTropicY
    );
    
    // 冬至→次年春分
    ctx.bezierCurveTo(
        padding + 1.1 * width, southTropicY,
        padding + 1.1 * width, xAxis,
        padding + width, xAxis
    );
    
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // 添加箭头指示方向
    drawArrowLight(ctx, padding + 0.25 * width, (xAxis + northTropicY) / 2, Math.PI / 4);
    drawArrowLight(ctx, padding + 0.5 * width, (xAxis + northTropicY) / 2, -Math.PI / 4);
    drawArrowLight(ctx, padding + 0.75 * width, (xAxis + southTropicY) / 2, -Math.PI / 4);
    drawArrowLight(ctx, padding + 0.95 * width, (xAxis + southTropicY) / 2, Math.PI / 4);
    
    // 添加节点标记 (a,b,c,d)
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.font = 'bold 11px Arial';
    ctx.fillText('a', mainSeasons[0].x - 10, xAxis - 10);
    ctx.fillText('b', mainSeasons[1].x + 5, northTropicY - 10);
    ctx.fillText('c', mainSeasons[2].x - 10, xAxis - 10);
    ctx.fillText('d', mainSeasons[3].x + 5, southTropicY + 15);
    
    // 添加标题
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('太阳黄纬度变化图', canvas.width / 2, 15);
}

// 亮色版箭头
function drawArrowLight(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    
    // 绘制箭头
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-12, -6);
    ctx.lineTo(-9, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fillStyle = '#ffa500';
    ctx.fill();
    
    ctx.restore();
}

// 更新太阳高度角轨迹图
function updateTrajectoryChart(sunDeclination, sunAltitude) {
    const canvas = document.getElementById('trajectoryChart');
    const ctx = canvas.getContext('2d');
    
    // 重新绘制基础图表
    initTrajectoryChart();
    
    const padding = 30;
    const width = canvas.width - 2 * padding;
    const height = canvas.height - 2 * padding;
    const xAxis = canvas.height / 2;
    
    // 计算当前日期在轨迹上的位置
    const dayRatio = currentDay / 365;
    let x = padding + dayRatio * width;
    if (x > padding + width) x = padding + width;
    
    // 计算对应的y坐标（太阳高度角直射点）
    const y = xAxis - (sunDeclination / 23.44) * 0.4 * height;
    
    // 绘制当前位置指示红点
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#ff4444';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // 添加当前北纬标记
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'left';
    
    // 标记当前点的经纬度
    let declinationText = '';
    if (Math.abs(sunDeclination) < 0.5) {
        declinationText = '北纬0.0°';
    } else if (sunDeclination > 0) {
        declinationText = `北纬${sunDeclination.toFixed(1)}°`;
    } else {
        declinationText = `南纬${Math.abs(sunDeclination).toFixed(1)}°`;
    }
    
    // 添加文本框背景
    const textWidth = ctx.measureText(declinationText).width + 10;
    const textHeight = 20;
    const textX = x + 10;
    const textY = y - 25;
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(textX - 5, textY - 15, textWidth, textHeight);
    
    ctx.fillStyle = '#ff9900';
    ctx.textAlign = 'left';
    ctx.fillText(declinationText, textX, textY);
} 