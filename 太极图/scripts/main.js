document.addEventListener('DOMContentLoaded', () => {
    const compass = document.getElementById('compass');
    const size = compass.parentElement.offsetWidth;
    compass.style.width = `${size}px`;
    compass.style.height = `${size}px`;
    const center = size / 2;

    // 添加指针
    function createPointer() {
        const container = document.createElement('div');
        container.className = 'pointer-container';
        
        const pointer = document.createElement('div');
        pointer.className = 'pointer';
        
        container.appendChild(pointer);
        compass.parentElement.appendChild(container);

        // 添加点击事件
        container.addEventListener('click', () => {
            // 如果已经在旋转，则不做任何操作
            if (compass.classList.contains('spinning')) return;

            // 随机旋转角度 - 至少旋转2圈，最多5圈
            const minRotation = 720; // 最少两圈
            const randomRotation = Math.floor(Math.random() * 1080) + minRotation; // 额外旋转最多3圈
            
            // 重置之前的变换
            const currentRotation = getComputedStyle(compass).transform;
            const currentAngle = getCurrentRotationAngle(currentRotation);
            
            // 新的旋转角度 = 当前角度 + 随机旋转量
            const newRotation = currentAngle + randomRotation;
            
            // 应用旋转
            compass.style.transition = 'transform 8s cubic-bezier(0.1, 0.7, 0.1, 1)';
            compass.style.transform = `rotate(${newRotation}deg)`;
            compass.classList.add('spinning');

            // 添加旋转音效
            playSpinSound();

            // 旋转结束后移除动画类
            setTimeout(() => {
                compass.classList.remove('spinning');
                // 保持旋转后的位置
                compass.style.transition = 'none';
            }, 8000);
        });

        // 添加指针点击效果
        container.addEventListener('mousedown', () => {
            // 倒三角形缩小效果
            pointer.style.transform = 'scale(0.9) translateY(-5%)';
        });
        
        container.addEventListener('mouseup', () => {
            pointer.style.transform = 'scale(1) translateY(0)';
        });
        
        container.addEventListener('mouseleave', () => {
            pointer.style.transform = 'scale(1) translateY(0)';
        });
    }

    // 获取当前旋转角度
    function getCurrentRotationAngle(transformValue) {
        if (!transformValue || transformValue === 'none') return 0;
        
        const values = transformValue.split('(')[1].split(')')[0].split(',');
        const a = parseFloat(values[0]);
        const b = parseFloat(values[1]);
        
        return Math.round(Math.atan2(b, a) * (180 / Math.PI));
    }

    // 播放旋转音效
    function playSpinSound() {
        // 可以在这里添加音效代码
        // 例如：const audio = new Audio('spin-sound.mp3'); audio.play();
    }

    // 调整节气位置，使每个节气位于对应刻度区间内
    const solarTerms = [
        { name: '冬至', angle: 7.5 }, { name: '小寒', angle: 22.5 }, { name: '大寒', angle: 37.5 },
        { name: '立春', angle: 52.5 }, { name: '雨水', angle: 67.5 }, { name: '惊蛰', angle: 82.5 },
        { name: '春分', angle: 97.5 }, { name: '清明', angle: 112.5 }, { name: '谷雨', angle: 127.5 },
        { name: '立夏', angle: 142.5 }, { name: '小满', angle: 157.5 }, { name: '芒种', angle: 172.5 },
        { name: '夏至', angle: 187.5 }, { name: '小暑', angle: 202.5 }, { name: '大暑', angle: 217.5 },
        { name: '立秋', angle: 232.5 }, { name: '处暑', angle: 247.5 }, { name: '白露', angle: 262.5 },
        { name: '秋分', angle: 277.5 }, { name: '寒露', angle: 292.5 }, { name: '霜降', angle: 307.5 },
        { name: '立冬', angle: 322.5 }, { name: '小雪', angle: 337.5 }, { name: '大雪', angle: 352.5 }
    ];

    const earthlyBranches = [
        { name: '子', angle: 0 }, { name: '丑', angle: 30 }, { name: '寅', angle: 60 },
        { name: '卯', angle: 90 }, { name: '辰', angle: 120 }, { name: '巳', angle: 150 },
        { name: '午', angle: 180 }, { name: '未', angle: 210 }, { name: '申', angle: 240 },
        { name: '酉', angle: 270 }, { name: '戌', angle: 300 }, { name: '亥', angle: 330 }
    ];
    
    const trigrams = [
        { name: '坤', symbol: '☷', angle: 0 }, { name: '震', symbol: '☳', angle: 45 },
        { name: '离', symbol: '☲', angle: 90 }, { name: '兑', symbol: '☱', angle: 135 },
        { name: '乾', symbol: '☰', angle: 180 }, { name: '巽', symbol: '☴', angle: 225 },
        { name: '坎', symbol: '☵', angle: 270 }, { name: '艮', symbol: '☶', angle: 315 }
    ];

    function createLayers() {
        const layers = ['scale-ring', 'solar-terms-ring', 'earthly-branches-ring', 'trigrams-ring', 'taiji-center'];
        layers.forEach(layerClass => {
            const div = document.createElement('div');
            div.className = `layer ${layerClass}`;
            compass.appendChild(div);
        });

        // 为太极中心添加图片
        const taijiCenter = compass.querySelector('.taiji-center');
        const taijiImg = document.createElement('img');
        taijiImg.src = 'taiji.jpg';
        taijiImg.style.width = '100%';
        taijiImg.style.height = '100%';
        taijiImg.style.borderRadius = '50%';
        taijiImg.style.objectFit = 'cover';
        taijiImg.style.transform = 'rotate(90deg)'; // 顺时针旋转90度
        taijiCenter.appendChild(taijiImg);
    }

    function createRadialLines() {
        // 创建放射状的线条，从太极中心延伸到刻度线以外
        const lineLength = center * 2.2; // 延长线条长度，使其超出罗盘更多
        
        // 为每个节气创建放射状线条
        solarTerms.forEach(term => {
            const angle = term.angle;
            const line = document.createElement('div');
            line.className = 'radial-line';
            line.style.width = `${lineLength}px`;
            // 调整线条的起始点，使其从中心开始，穿过节气点
            line.style.transform = `translateX(0) translateY(-50%) rotate(${angle}deg)`;
            compass.appendChild(line);
        });
    }

    function createScale() {
        const outerRadius = center;
        const tickLongLength = 12;
        const tickMediumLength = 8;
        const tickShortLength = 4;
        const textRadius = center - 25;

        // 创建刻度线 - 每1度一个小刻度
        for (let i = 0; i < 360; i++) {
            const angle = i;
            const tick = document.createElement('div');
            let tickClass = 'tick tick-deg';
            let tickLength = tickShortLength;
            
            if (angle % 15 === 0) {
                tickClass = 'tick tick-15-deg';
                tickLength = tickLongLength;
            } else if (angle % 5 === 0) {
                tickClass = 'tick tick-5-deg';
                tickLength = tickMediumLength;
            }
            
            tick.className = tickClass;
            tick.style.transform = `translateX(-50%) translateY(-50%) rotate(${angle}deg) translateX(${outerRadius - tickLength}px)`;
            tick.style.width = `${tickLength}px`;
            compass.appendChild(tick);

            // 只在15度的倍数处添加数字标签
            if (angle % 15 === 0) {
                const text = document.createElement('div');
                text.className = 'label tick-text';
                text.textContent = angle;
                text.style.transform = `translateX(-50%) translateY(-50%) rotate(${angle}deg) translateX(${textRadius}px) rotate(90deg)`;
                compass.appendChild(text);
            }
        }
    }
    
    function createLabels(items, className, radius, textCorrectionAngle) {
        items.forEach(item => {
            const label = document.createElement('div');
            label.className = `label ${className}`;
            label.textContent = item.name;
            label.style.transform = `translateX(-50%) translateY(-50%) rotate(${item.angle}deg) translateX(${radius}px) rotate(${textCorrectionAngle}deg)`;
            compass.appendChild(label);
        });
    }

    function createTrigrams() {
        const radius = center - 112.5;
        const textCorrectionAngle = 90;

        trigrams.forEach(item => {
            const container = document.createElement('div');
            container.className = 'label trigram-container';

            const symbolSpan = document.createElement('span');
            symbolSpan.className = 'trigram-symbol';
            symbolSpan.textContent = item.symbol;

            const charSpan = document.createElement('span');
            charSpan.className = 'trigram-char';
            charSpan.textContent = item.name;

            container.appendChild(charSpan);
            container.appendChild(symbolSpan);
            
            container.style.transform = `translateX(-50%) translateY(-50%) rotate(${item.angle}deg) translateX(${radius}px) rotate(${textCorrectionAngle}deg)`;

            compass.appendChild(container);
        });
    }

    // 创建圆形和各种元素
    createLayers();
    createScale();
    createLabels(solarTerms, 'solar-term', center - 42.5, 90);
    createLabels(earthlyBranches, 'earthly-branch', center - 77.5, 90);
    createTrigrams();
    // 在最后创建放射状线条，确保它们位于最上层
    createRadialLines();
    // 创建指针
    createPointer();
});