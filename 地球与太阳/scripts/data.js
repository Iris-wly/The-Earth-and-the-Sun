/**
 * 二十四节气数据与全局变量定义
 */

// 24节气数据
export const solarTermsData = [
    { name: "春分", day: 80, description: "昼夜等长，太阳直射赤道，春季开始。阳气上升，自然界阴阳平衡。" },
    { name: "清明", day: 95, description: "气温回升，万物复苏，清明时节雨纷纷。祭祖扫墓，缅怀先人。" },
    { name: "谷雨", day: 110, description: "春雨贵如油，谷物生长的好时节。雨量充沛，利于农作物生长。" },
    { name: "立夏", day: 125, description: "夏季开始，气温显著升高。天气转热，蛙声初闻，蝉开始鸣叫。" },
    { name: "小满", day: 140, description: "夏熟作物籽粒开始饱满，但未成熟。麦类等浆果开始灌浆饱满。" },
    { name: "芒种", day: 155, description: "有芒作物成熟，夏播作物播种。麦穗开始结实，农民忙于收割。" },
    { name: "夏至", day: 172, description: "太阳直射北回归线，北半球白昼最长。阳气达到顶点，炎热开始。" },
    { name: "小暑", day: 187, description: "气温高但不是最热，暑热开始。降雨增多，湿度增大，闷热难耐。" },
    { name: "大暑", day: 202, description: "一年中最热的时期，酷暑难耐。三伏天，地表蒸发旺盛，热气袭人。" },
    { name: "立秋", day: 217, description: "秋季开始，但暑热未消。凉意渐生，蝉声渐弱，树叶开始发黄。" },
    { name: "处暑", day: 232, description: "炎热结束，秋高气爽。暑气渐退，天气变得凉爽宜人。" },
    { name: "白露", day: 247, description: "气温下降，露水增多，秋意渐浓。清晨草木上有白色露珠。" },
    { name: "秋分", day: 265, description: "昼夜等长，太阳直射赤道，秋季过半。阴阳再次平衡，昼夜温差变大。" },
    { name: "寒露", day: 280, description: "气温更低，露水接近结冰。早晨露水冰凉，草木渐枯，秋意深浓。" },
    { name: "霜降", day: 295, description: "开始出现霜冻，秋季即将结束。草木开始结霜，昆虫进入冬眠。" },
    { name: "立冬", day: 310, description: "冬季开始，万物收藏。阳气潜藏，万物闭藏，北方地区开始降雪。" },
    { name: "小雪", day: 325, description: "开始降雪，但雪量不大。天气寒冷，小雪初降，大地渐白。" },
    { name: "大雪", day: 340, description: "雪量增大，天寒地冻。雪花飘飘，覆盖大地，天地一片银装素裹。" },
    { name: "冬至", day: 355, description: "太阳直射南回归线，北半球白昼最短。阴气达到顶点，寒冷加剧。" },
    { name: "小寒", day: 5, description: "开始进入严寒期，但不是最冷。天地封冻，寒气袭人，农历新年将至。" },
    { name: "大寒", day: 20, description: "一年中最冷的时期，滴水成冰。寒气逼人，万物潜伏，农民准备春耕。" },
    { name: "立春", day: 35, description: "春季开始，万物复苏的前兆。东风解冻，草木萌动，大地开始苏醒。" },
    { name: "雨水", day: 50, description: "降雨增多，气温回升。冰雪融化，降水增多，湿气渐重。" },
    { name: "惊蛰", day: 65, description: "春雷惊醒蛰伏的动物，春意盎然。春雷始鸣，惊醒蛰伏的虫类。" }
];

// 为保持兼容，创建solarTerms变量指向solarTermsData
export const solarTerms = solarTermsData;

// 全局变量
export let currentDay = 80; // 修改为春分对应的日期（第80天）
export let animationSpeed = 1;
export let currentTerm = solarTerms[0];
export let isPlaying = true;

// 提供修改currentDay的函数
export function updateCurrentDay(value) {
    currentDay = value;
}

// 设置当前播放状态
export function setPlaying(value) {
    isPlaying = value;
}

// 设置当前节气
export function setCurrentTerm(term) {
    currentTerm = term;
}

// 设置动画速度
export function setAnimationSpeed(value) {
    animationSpeed = value;
}