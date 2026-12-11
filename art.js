/* Kho DIY: hình minh họa SVG theo loại linh kiện/module.
   pick(it) chọn kiểu hình từ tên, mã, nhóm; draw(motif) vẽ thân hình trong khung 320x180.
   Luôn là minh họa có nhãn, không phải ảnh sản phẩm. */
(function (root) {
  'use strict';
  const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  // Thứ tự quan trọng: luật cụ thể trước, luật theo nhóm sau.
  const RULES = [
    ['ledstrip', /\b(ws2812|ws2815|sk6812|neopixel|led strip|day led|led tape)\b/],
    ['solar', /\b(solar panel|tam pin mat troi|pin nang luong mat troi)\b/],
    ['ultrasonic', /\b(hc-?sr04|jsn-?sr04|ultrasonic|sieu am|rcwl-?1601|us-?100)\b/],
    ['soil', /\b(soil|do am dat|water level|rain sensor|cam bien mua)\b/],
    ['dht', /\b(dht11|dht22|am2302|am2320|aht10|aht20|sht3\d|sht4\d|humidity|do am)\b/],
    ['pir', /\b(pir|hc-?sr501|am312|hc-?sr505)\b/],
    ['mq', /\b(mq-?\d+|gas sensor|cam bien khi)\b/],
    ['camera', /\b(camera|ov2640|ov5640|ov7670|esp32-?cam|lens)\b/],
    ['oled', /\b(oled|ssd1306|sh1106|ssd1309)\b/],
    ['eink', /\b(e-?ink|e-?paper|epaper)\b/],
    ['lcd', /\b(lcd ?1602|lcd ?2004|1602|2004|character lcd|hd44780)\b/],
    ['tft', /\b(tft|ili9341|st7789|st7735|ips display|hmi|touch screen|man hinh)\b/],
    ['servo', /\b(servo|sg90|mg90|mg996|mg995)\b/],
    ['stepdrv', /\b(a4988|drv8825|tmc2\d{3}|tmc5160|stepper driver|stepper motor driver|driver dong co buoc|uln2003)\b/],
    ['stepper', /\b(nema ?\d+|28byj|stepper motor|dong co buoc)\b/],
    ['motordrv', /\b(l298|l293|bts7960|tb6612|drv8833|drv8871|h-?bridge|motor driver|motor control|bldc|esc|foc)\b/],
    ['dcmotor', /\b(dc motor|tt motor|gear motor|dong co dc|vibration motor|n20)\b/],
    ['relay', /\b(relay|ro ?le|ssr|contactor)\b/],
    ['rf', /\b(lora|sx127\d|sx126\d|nrf24|cc1101|zigbee|433 ?mhz|315 ?mhz|rf module|antenna|anten|gps|neo-?6m|hc-?12|rfid|rc522|pn532|nfc)\b/],
    ['imu', /\b(mpu6050|mpu9250|icm-?\d+|bno0\d+|adxl\d+|lsm\d+|imu|gyro|accelerometer|hmc5883|qmc5883|bmp\d+|bme\d+|barometer|ina\d+|acs7\d+|hx711|max3010\d|current sensor|load cell)\b/],
    ['audio', /\b(audio|amplifier|amp\b|pam8\d+|tpa3\d+|tda\d+|pcm510\d|dac|i2s|mp3|df ?player|speaker|loa|microphone|mic)\b/],
    ['iron', /\b(solder|han|hot air|t12|ts100|ts101|pinecil|rework)\b/],
    ['charger', /\b(tp4056|tp5100|ip5306|charger|charging|sac pin|usb-?c pd|power delivery|pd trigger|qc ?3)\b/],
    ['bms', /\b(bms|balance|can bang|protection board|bao ve pin)\b/],
    ['battery', /\b(18650|21700|lipo|li-?ion cell|battery holder|pin lithium|(?<!load )cell)\b/],
    ['dcdc', /\b(buck|boost|lm2596|mp1584|xl6009|xl4015|mt3608|dc[- ]?dc|step-?down|step-?up|ha ap|tang ap|regulator module)\b/],
    ['plc', /\b(plc|modbus|din rail|rs485|rs-?485|can bus|canbus|mcp2515|max485|tja10\d+|io module|industrial)\b/],
    ['acdc', /\b(ac-?dc|hlk-|switching power|power supply|nguon to ong|isolated|cach ly|smps)\b/],
    ['esp', /\b(esp32|esp8266|esp-?\d+|nodemcu|wemos|d1 mini|xiao|seeed|nrf52|stm32|rp2040|rp2350|ch32|attiny|atmega|arduino nano|pro micro|blue ?pill|devkit|dev board|development board|microcontroller)\b/],
    ['car', /\b(obd|car |automotive|motorcycle|xe may|o to|vehicle)\b/],
    ['heater', /\b(heater|heating|gia nhiet|ptc|peltier|tec1|thermostat|w1209|xh-?w3001|fan)\b/],
    ['meter', /\b(multimeter|oscilloscope|meter|tester|logic analyzer|dong ho do|do kiem|voltmeter|ammeter)\b/],
    ['printer', /\b(3d print|printer|extruder|hotend|nozzle|filament|bambu|prusa|ender|klipper)\b/],
    ['cnc', /\b(cnc|laser engraver|grbl|spindle|router|gantry|linear rail|lead screw|ball screw)\b/],
    ['robotarm', /\b(robot arm|robotic arm|tay may|gripper|robot)\b/],
    ['ledmod', /\b(led driver|max7219|rgb|pwm dimmer|led matrix|cob)\b/],
    ['ic', /\b(ne555|555 timer|lm358|lm393|op ?amp|comparator|cd40\d+|74hc\d+|74ls\d+|pcf8574|ds3231|ds1307|rtc|eeprom|optocoupler|pc817|ic)\b/],
    ['resistor', /\b(resistor|dien tro)\b/], ['capacitor', /\b(capacitor|tu dien)\b/], ['diode', /\b(diode|1n400\d|1n58\d\d|zener)\b/],
    ['led', /\b(led 5mm|led 3mm|den led|led don)\b/], ['transistor', /\b(transistor|2n2222|bc547|s8050|2n3904)\b/], ['to220', /\b(mosfet|irf\w+|irlz\w+|lm7805|78\d\d|ams1117|lm317|triac|bta\d+|scr)\b/],
    ['pot', /\b(potentiometer|bien tro|trimmer|rotary encoder|encoder|joystick)\b/], ['button', /\b(button|nut nhan|switch|cong tac|keypad)\b/], ['buzzer', /\b(buzzer|coi)\b/], ['crystal', /\b(crystal|thach anh|oscillator)\b/],
    ['breadboard', /\b(breadboard|test board|jumper)\b/], ['kit', /\b(kit|starter)\b/]
  ];
  const GROUPS = [
    [/cam bien|do luong/, 'sensor'], [/vi dieu khien|board/, 'esp'], [/oled|tft|e-ink|hmi/, 'tft'], [/nguon ac|cach ly/, 'acdc'], [/dc.dc/, 'dcdc'], [/sac pin|power delivery/, 'charger'],
    [/bms/, 'bms'], [/nguon dien|pin/, 'battery'], [/driver dong co buoc/, 'stepdrv'], [/bldc|dieu khien dong co/, 'motordrv'], [/am thanh|dac|dsp/, 'audio'], [/rs485|can|uart|giao tiep/, 'plc'],
    [/plc|modbus|cong nghiep/, 'plc'], [/relay|timer|logic/, 'relay'], [/rf|lora|zigbee|anten/, 'rf'], [/iot|truyen thong/, 'rf'], [/led|anh sang/, 'ledmod'], [/bao ve|giam sat dien/, 'meter'],
    [/mat troi|mppt/, 'solar'], [/o to|xe may|obd/, 'car'], [/nhiet|gia nhiet/, 'heater'], [/thiet bi do/, 'meter'], [/han|sua chua/, 'iron'], [/in 3d|che tao nhanh/, 'printer'],
    [/cnc|tu dong hoa/, 'cnc'], [/co khi/, 'cnc'], [/robot|tay may/, 'robotarm'], [/ai|thi giac/, 'camera'], [/kit/, 'kit'], [/che tao may/, 'gear'], [/mach chuc nang|pcb/, 'board']
  ];
  const NAMES = { ledstrip: 'Dải LED', solar: 'Tấm pin mặt trời', ultrasonic: 'Cảm biến siêu âm', dht: 'Cảm biến nhiệt ẩm', pir: 'Cảm biến chuyển động', mq: 'Cảm biến khí', soil: 'Cảm biến đất, nước', camera: 'Module camera', oled: 'Màn hình OLED', eink: 'Màn hình e-ink', lcd: 'Màn hình LCD ký tự', tft: 'Màn hình TFT', servo: 'Servo', stepper: 'Động cơ bước', stepdrv: 'Driver động cơ bước', motordrv: 'Mạch điều khiển động cơ', dcmotor: 'Động cơ DC', relay: 'Module relay', rf: 'Module vô tuyến', audio: 'Mạch âm thanh', charger: 'Mạch sạc', bms: 'Mạch bảo vệ pin', battery: 'Pin', dcdc: 'Mạch nguồn DC-DC', acdc: 'Nguồn AC-DC', imu: 'Module cảm biến', esp: 'Bo vi điều khiển', plc: 'Module công nghiệp, giao tiếp', car: 'Thiết bị ô tô, xe máy', heater: 'Nhiệt, làm mát', meter: 'Thiết bị đo', iron: 'Dụng cụ hàn', printer: 'Máy in 3D', cnc: 'Máy CNC', robotarm: 'Robot', ledmod: 'Module LED', ic: 'IC chân cắm', resistor: 'Điện trở', capacitor: 'Tụ điện', diode: 'Diode', led: 'LED', transistor: 'Vỏ TO-92', inductor: 'Cuộn cảm', fuse: 'Cầu chì', varistor: 'Varistor', module: 'Module', valve: 'Van điện từ', to220: 'Linh kiện vỏ TO-220', pot: 'Biến trở, núm xoay', button: 'Nút nhấn, công tắc', buzzer: 'Còi', crystal: 'Thạch anh', breadboard: 'Breadboard', kit: 'Bộ kit', sensor: 'Module cảm biến', gear: 'Cơ cấu máy', board: 'Bo mạch' };

  function pick(it) {
    const m = it.image && it.image.motif;
    if (m && !['board', 'build'].includes(m) && !(m === 'chip' && it.origin === 'catalog')) return m;
    const grp = fold(it.group || '');
    const t = ' ' + fold([it.nameEn, grp ? fold(it.nameVi).split(grp).join(' ') : it.nameVi, (it.codes || []).join(' '), (it.modelRefs || []).join(' '), it.chip].join(' ')).replace(/[_/]/g, ' ') + ' ';
    for (const [k, re] of RULES) if (re.test(t)) return k;
    const g = fold(it.group || (it.topics || [])[0] || '');
    for (const [re, k] of GROUPS) if (re.test(g)) return k;
    return it.kind === 'build' ? 'build' : 'board';
  }

  /* ---- mảnh vẽ ---- */
  const R = (x, y, w, h, f, rx, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx || 0}" fill="${f}"${extra || ''}/>`;
  const Ci = (x, y, r, f, extra) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${extra || ''}/>`;
  const P = (d, f, extra) => `<path d="${d}" fill="${f || 'none'}"${extra || ''}/>`;
  const hdr = (x, y, n, vert) => Array.from({ length: n }, (_, i) => R(vert ? x : x + i * 9, vert ? y + i * 9 : y, 7, 7, '#d9c27a', 1)).join('');
  const holes = (x, y, w, h) => Ci(x + 6, y + 6, 3, '#0b1630', ' opacity=".5"') + Ci(x + w - 6, y + 6, 3, '#0b1630', ' opacity=".5"') + Ci(x + 6, y + h - 6, 3, '#0b1630', ' opacity=".5"') + Ci(x + w - 6, y + h - 6, 3, '#0b1630', ' opacity=".5"');
  const pcb = (x, y, w, h, c) => R(x, y, w, h, c || '#1f4fa8', 5) + holes(x, y, w, h);
  const screw = (x, y, n, c) => Array.from({ length: n }, (_, i) => R(x + i * 18, y, 17, 18, c || '#2f8f5b', 2) + Ci(x + i * 18 + 8.5, y + 9, 5, '#c9d1dd') + P(`M${x + i * 18 + 5} ${y + 9}h7`, '', ' stroke="#555" stroke-width="1.6"')).join('');
  const leds = (x, y) => Ci(x, y, 3, '#ff5a36') + Ci(x + 10, y, 3, '#4fd18a');
  const chipq = (x, y, w, h) => R(x, y, w, h, '#1b2233', 2);
  const legs = (x, y, n, gap, len) => Array.from({ length: n }, (_, i) => R(x + i * gap, y, 3, len, '#b8c2d6')).join('');
  const screen = (x, y, w, h, c) => R(x - 6, y - 6, w + 12, h + 12, '#11151f', 4) + R(x, y, w, h, c, 2);

  const D = {
    resistor: () => P('M40 90H110M210 90H280', '', ' stroke="#b8c2d6" stroke-width="4"') + R(110, 72, 100, 36, '#e9d3a5', 18) + R(128, 72, 10, 36, '#8b4a1c') + R(146, 72, 10, 36, '#111') + R(164, 72, 10, 36, '#e2342b') + R(188, 72, 8, 36, '#c9a44a'),
    capacitor: () => R(118, 34, 64, 96, '#2b4fb3', 10) + R(162, 34, 14, 96, '#c9d6f5') + P('M166 50v8M166 70v8M166 90v8', '', ' stroke="#2b4fb3" stroke-width="3"') + R(118, 34, 64, 12, '#9aa3b8', 6) + legs(134, 130, 2, 28, 28) + Ci(240, 92, 22, '#d9a441') + legs(232, 112, 2, 14, 30),
    diode: () => P('M40 90H120M200 90H280', '', ' stroke="#b8c2d6" stroke-width="4"') + R(120, 72, 80, 36, '#1b2233', 8) + R(178, 72, 12, 36, '#c9d1dd'),
    led: () => P('M120 110a40 40 0 0 1 80 0v12h-80Z', '#ff4d4d') + P('M132 104a28 28 0 0 1 34-26', '', ' stroke="#ffd0d0" stroke-width="5" stroke-linecap="round"') + R(114, 122, 92, 8, '#e04545', 2) + legs(146, 130, 2, 26, 36),
    transistor: () => P('M126 44h68v66h-68Z', '#1b2233') + P('M126 44a34 20 0 0 1 68 0', '#1b2233') + legs(138, 110, 3, 21, 46) + R(134, 60, 52, 4, '#3a4660'),
    to220: () => R(124, 24, 72, 34, '#c9d1dd', 3) + Ci(160, 40, 8, '#8a96b3') + R(124, 56, 72, 60, '#1b2233', 3) + legs(136, 116, 3, 22, 44),
    ic: () => R(96, 64, 128, 56, '#1b2233', 4) + legs(104, 46, 6, 20, 18) + legs(104, 120, 6, 20, 18) + Ci(108, 92, 6, '#3a4660'),
    pot: () => Ci(160, 80, 46, '#2b4fb3') + Ci(160, 80, 18, '#c9d1dd') + R(156, 62, 8, 20, '#555') + legs(130, 126, 3, 30, 30),
    button: () => R(110, 50, 100, 100, '#1b2233', 6) + Ci(160, 100, 30, '#5b5f6b') + Ci(160, 100, 22, '#7a7f8c') + legs(116, 150, 2, 84, 16) + R(236, 76, 46, 24, '#c9d1dd', 4) + R(242, 62, 12, 20, '#8a96b3', 3),
    buzzer: () => Ci(160, 86, 52, '#1b2233') + Ci(160, 86, 8, '#0b0f17') + legs(146, 136, 2, 26, 26),
    crystal: () => R(104, 58, 112, 52, '#c9d1dd', 26) + R(114, 66, 92, 36, '#e6ebf3', 18) + legs(140, 110, 2, 38, 36),
    breadboard: () => R(30, 36, 260, 112, '#eef0f4', 6) + Array.from({ length: 4 }, (_, r) => Array.from({ length: 24 }, (_, c) => R(44 + c * 10, 54 + r * 22 + (r > 1 ? 10 : 0), 4, 4, '#8a96b3')).join('')).join('') + R(30, 96, 260, 4, '#d0d4dc'),
    relay: () => pcb(44, 34, 232, 112, '#1f4fa8') + R(90, 50, 104, 74, '#2b6fe0', 4) + P('M104 64h76', '', ' stroke="#9cc0ff" stroke-width="2"') + screw(210, 60, 3) + hdr(56, 60, 3, true) + leds(70, 132),
    sensor: () => pcb(80, 44, 160, 96, '#1f4fa8') + Ci(160, 84, 22, '#c9d1dd') + Ci(160, 84, 12, '#2b2f3a') + hdr(124, 124, 4) + leds(96, 58),
    ultrasonic: () => pcb(40, 48, 240, 96, '#1f4fa8') + Ci(110, 92, 34, '#c9d1dd') + Ci(110, 92, 24, '#3a3f4b') + Ci(210, 92, 34, '#c9d1dd') + Ci(210, 92, 24, '#3a3f4b') + R(148, 56, 24, 14, '#c9d1dd', 2) + hdr(142, 132, 4),
    dht: () => R(116, 30, 88, 108, '#3d8be0', 6) + Array.from({ length: 5 }, (_, r) => Array.from({ length: 4 }, (_, c) => R(130 + c * 16, 44 + r * 16, 10, 10, '#1d4f99', 2)).join('')).join('') + legs(130, 138, 4, 18, 26),
    pir: () => pcb(90, 94, 140, 50, '#2f8f5b') + P('M110 96a50 50 0 0 1 100 0Z', '#f4f6fa') + P('M126 96a34 34 0 0 1 68 0', '', ' stroke="#d5dae4" stroke-width="2"') + P('M142 96a18 18 0 0 1 36 0', '', ' stroke="#d5dae4" stroke-width="2"') + hdr(146, 134, 3),
    mq: () => pcb(90, 70, 140, 76, '#1f4fa8') + Ci(160, 66, 34, '#c9d1dd') + Ci(160, 66, 26, '#9aa3b8', ' stroke="#777" stroke-dasharray="2 3"') + hdr(134, 134, 4) + R(196, 108, 22, 16, '#3a6fd8', 2),
    soil: () => R(100, 30, 120, 40, '#c9a44a', 4) + P('M120 70v90l12 8 12-8V70M176 70v90l12 8 12-8V70', '#c9a44a') + hdr(136, 36, 3),
    imu: () => pcb(100, 46, 120, 88, '#6a3fb5') + chipq(144, 74, 32, 32) + hdr(108, 120, 8) + R(196, 58, 12, 8, '#d9c27a', 1),
    camera: () => pcb(90, 40, 140, 110, '#1b2233') + Ci(160, 92, 34, '#2b2f3a') + Ci(160, 92, 24, '#0b0f17') + Ci(160, 92, 12, '#243a73') + Ci(152, 84, 4, '#8fb3ff') + R(130, 140, 60, 18, '#d9a441', 2),
    oled: () => pcb(78, 26, 164, 126, '#1f4fa8') + screen(94, 46, 132, 72, '#05070c') + P('M104 62h70M104 78h100M104 94h56', '', ' stroke="#5fb0ff" stroke-width="5"') + hdr(124, 30, 4),
    lcd: () => pcb(30, 30, 260, 122, '#2f8f5b') + screen(52, 54, 216, 64, '#7fc36f') + Array.from({ length: 2 }, (_, r) => Array.from({ length: 16 }, (_, c) => R(58 + c * 13, 62 + r * 26, 10, 18, '#5ea64f', 1)).join('')).join('') + hdr(44, 34, 16),
    tft: () => pcb(64, 24, 192, 132, '#b23a3a') + screen(82, 38, 156, 98, '#1a2b55') + Ci(130, 82, 16, '#ffd25a') + P('M82 136l46-40 30 26 34-34 46 48Z', '#3fbf7f'),
    eink: () => pcb(64, 30, 192, 120, '#1b2233') + screen(82, 44, 156, 90, '#e8e6df') + P('M96 64h90M96 82h120M96 100h70', '', ' stroke="#33363d" stroke-width="6"'),
    inductor: () => legs(130, 120, 2, 56, 34) + Ci(160, 84, 44, '#3a3f4b') + Ci(160, 84, 20, '#e9f0ff') + Array.from({ length: 14 }, (_, i) => `<rect x="157" y="36" width="6" height="22" fill="#c87a3a" transform="rotate(${i * 360 / 14} 160 84)"/>`).join(''),
    fuse: () => P('M30 90H80M240 90H280', '', ' stroke="#b8c2d6" stroke-width="4"') + R(80, 70, 22, 40, '#c9d1dd', 3) + R(218, 70, 22, 40, '#c9d1dd', 3) + R(102, 74, 116, 32, '#dbe7f7', 4, ' opacity=".85"') + P('M102 90c20-10 30 10 58 0s38-10 58 0', '', ' stroke="#8a96b3" stroke-width="2"'),
    varistor: () => Ci(160, 80, 44, '#1d6fb8') + P('M140 72h40M140 88h28', '', ' stroke="#cfe0ff" stroke-width="4"') + legs(146, 122, 2, 26, 40),
    module: () => pcb(96, 46, 128, 92, '#1f4fa8') + chipq(140, 66, 40, 40) + hdr(118, 124, 6) + leds(204, 58),
    valve: () => R(70, 96, 180, 36, '#c9d1dd', 6) + R(50, 104, 24, 20, '#9aa3b8', 3) + R(246, 104, 24, 20, '#9aa3b8', 3) + R(124, 36, 72, 60, '#1b2233', 6) + P('M132 50h56M132 64h56M132 78h56', '', ' stroke="#c87a3a" stroke-width="4"'),
    servo: () => R(96, 64, 128, 70, '#2b6fe0', 6) + R(80, 92, 160, 10, '#2459c0', 3) + Ci(130, 64, 20, '#e6ebf3') + P('M100 60h60l8 8-8 8h-60Z', '#f4f6fa') + P('M224 110h40', '', ' stroke="#e2342b" stroke-width="4"') + P('M224 116h40', '', ' stroke="#8b4a1c" stroke-width="4"'),
    stepper: () => R(104, 34, 112, 112, '#3a3f4b', 8) + R(112, 42, 96, 96, '#5b606c', 6) + Ci(160, 90, 22, '#8a909d') + R(156, 86, 64, 8, '#c9d1dd', 2) + Ci(118, 48, 4, '#222') + Ci(202, 48, 4, '#222') + Ci(118, 132, 4, '#222') + Ci(202, 132, 4, '#222'),
    dcmotor: () => R(70, 62, 130, 60, '#e2c044', 8) + R(200, 70, 40, 44, '#c9d1dd', 6) + R(240, 86, 40, 12, '#8a909d', 3) + R(58, 74, 14, 36, '#b8c2d6', 3) + P('M60 82h-20M60 102h-20', '', ' stroke="#e2342b" stroke-width="3"'),
    motordrv: () => pcb(40, 36, 240, 112, '#c0392b') + Array.from({ length: 8 }, (_, i) => R(120 + i * 10, 22, 6, 60, '#1b2233', 1)).join('') + R(116, 78, 84, 22, '#1b2233', 2) + screw(50, 116, 2, '#2b6fe0') + screw(234, 116, 2, '#2b6fe0') + screw(130, 120, 3, '#2b6fe0'),
    stepdrv: () => pcb(110, 50, 100, 90, '#6a3fb5') + Array.from({ length: 6 }, (_, i) => R(136 + i * 8, 56, 5, 40, '#c9d1dd', 1)).join('') + hdr(116, 126, 9) + Ci(186, 110, 7, '#d9c27a'),
    dcdc: () => pcb(50, 40, 220, 100, '#1f4fa8') + Ci(126, 90, 30, '#2b2f3a') + Ci(126, 90, 16, '#c87a3a') + R(176, 64, 30, 30, '#2b6fe0', 3) + Ci(191, 79, 7, '#d9c27a') + R(218, 74, 30, 40, '#1b2233', 3) + R(58, 72, 14, 36, '#d9c27a') + R(248, 72, 14, 36, '#d9c27a'),
    charger: () => pcb(90, 52, 140, 80, '#1f4fa8') + R(96, 76, 30, 34, '#c9d1dd', 4) + chipq(150, 78, 30, 30) + leds(200, 70) + R(214, 104, 14, 22, '#d9c27a') + R(196, 104, 14, 22, '#d9c27a'),
    bms: () => pcb(30, 62, 260, 60, '#2f8f5b') + chipq(60, 76, 30, 30) + chipq(110, 76, 22, 30) + chipq(150, 76, 22, 30) + chipq(190, 76, 22, 30) + Array.from({ length: 4 }, (_, i) => R(236 + i * 12, 70, 8, 44, '#d9c27a')).join(''),
    battery: () => R(60, 64, 200, 56, '#2b6fe0', 12) + R(250, 78, 16, 28, '#c9d1dd', 4) + R(60, 64, 40, 56, '#1d4f99', 12) + P('M150 80l-14 16h14l-6 16 20-22h-14l6-10Z', '#ffd25a'),
    acdc: () => R(50, 40, 220, 100, '#9aa3b8', 6) + Array.from({ length: 10 }, (_, i) => R(68 + i * 14, 52, 6, 46, '#6f7787', 2)).join('') + screw(78, 112, 7, '#1b2233'),
    esp: () => pcb(50, 46, 220, 92, '#1b2233') + R(130, 56, 94, 60, '#c9d1dd', 3) + R(204, 56, 20, 60, '#1b2233') + P('M208 62h12v6h-12v6h12v6h-12v6h12', '', ' stroke="#d9c27a" stroke-width="2"') + R(36, 78, 22, 28, '#b8c2d6', 3) + hdr(62, 48, 18) + hdr(62, 128, 18),
    rf: () => pcb(100, 56, 120, 84, '#2f8f5b') + chipq(124, 76, 40, 40) + R(196, 20, 8, 62, '#c9d1dd', 3) + P('M200 20c-10 4 10 8 0 12s10 8 0 12', '', ' stroke="#8a96b3" stroke-width="3"') + hdr(110, 126, 8),
    audio: () => pcb(40, 40, 240, 104, '#1f4fa8') + screw(52, 52, 2) + screw(234, 52, 2) + Ci(160, 82, 20, '#2b2f3a') + Ci(160, 82, 12, '#c9d1dd') + R(157, 66, 6, 14, '#555') + chipq(110, 104, 26, 26) + chipq(184, 104, 26, 26) + hdr(52, 128, 5) + leds(240, 126),
    plc: () => R(70, 30, 180, 120, '#dfe3ea', 6) + R(70, 30, 180, 26, '#2b6fe0', 6) + screw(84, 36, 9, '#1b2233') + R(96, 72, 64, 40, '#1b2233', 3) + leds(180, 80) + leds(180, 96) + R(60, 120, 200, 14, '#9aa3b8', 2),
    car: () => P('M50 118l22-36c6-10 14-14 26-14h96c12 0 20 6 28 14l34 36Z', '#2b6fe0') + R(40, 116, 240, 22, '#2459c0', 8) + Ci(96, 140, 16, '#1b2233') + Ci(226, 140, 16, '#1b2233') + R(124, 80, 30, 26, '#cfe0ff', 3) + R(164, 80, 30, 26, '#cfe0ff', 3),
    heater: () => R(70, 50, 100, 80, '#3a3f4b', 6) + P('M84 70h72M84 90h72M84 110h72', '', ' stroke="#ff8c6b" stroke-width="5"') + Ci(230, 90, 40, '#2b2f3a') + P('M230 90l-6-32c18 2 20 16 6 32ZM230 90l32 6c-2 18-16 20-32-6ZM230 90l6 32c-18-2-20-16-6-32ZM230 90l-32-6c2-18 16-20 32 6Z', '#9fb0d4'),
    meter: () => R(100, 22, 120, 140, '#f2b632', 12) + R(112, 34, 96, 44, '#b8d3a6', 4) + P('M124 64h20M152 64h40', '', ' stroke="#2b3b2b" stroke-width="6"') + Ci(160, 116, 26, '#1b2233') + R(158, 94, 4, 20, '#c9d1dd'),
    iron: () => P('M40 120l120-40 8 10-120 40Z', '#c9d1dd') + R(160, 66, 110, 30, '#2b6fe0', 12) + R(150, 70, 16, 22, '#1b2233', 3) + Ci(40, 124, 5, '#ff8c6b'),
    printer: () => R(60, 24, 200, 14, '#3a3f4b') + R(60, 24, 14, 136, '#3a3f4b') + R(246, 24, 14, 136, '#3a3f4b') + R(74, 70, 172, 10, '#5b606c') + R(140, 60, 40, 34, '#1b2233', 4) + P('M154 94h12l-6 10Z', '#d9c27a') + R(100, 132, 120, 10, '#2b6fe0') + P('M140 132c4-14 36-14 40 0', '#ff8c6b'),
    cnc: () => R(40, 132, 240, 14, '#3a3f4b') + R(70, 40, 14, 92, '#5b606c') + R(236, 40, 14, 92, '#5b606c') + R(70, 40, 180, 16, '#5b606c') + R(142, 56, 36, 50, '#1b2233', 4) + R(156, 106, 8, 18, '#c9d1dd') + R(110, 124, 100, 8, '#c87a3a'),
    robotarm: () => R(110, 138, 100, 18, '#3a3f4b', 4) + R(144, 120, 32, 20, '#2b6fe0', 4) + P('M160 124l-30-52', '', ' stroke="#2b6fe0" stroke-width="16" stroke-linecap="round"') + P('M130 72l64-24', '', ' stroke="#2b6fe0" stroke-width="12" stroke-linecap="round"') + Ci(160, 124, 9, '#c9d1dd') + Ci(130, 72, 8, '#c9d1dd') + P('M196 48l18-10M196 48l18 8', '', ' stroke="#c9d1dd" stroke-width="5" stroke-linecap="round"'),
    ledmod: () => pcb(60, 36, 200, 108, '#1b2233') + Array.from({ length: 4 }, (_, r) => Array.from({ length: 8 }, (_, c) => Ci(84 + c * 22, 58 + r * 22, 7, ['#ff4d4d', '#4fd18a', '#5fb0ff', '#ffd25a'][(r + c) % 4])).join('')).join(''),
    ledstrip: () => R(20, 74, 280, 34, '#f4f6fa', 3) + Array.from({ length: 7 }, (_, i) => R(34 + i * 40, 82, 18, 18, ['#ff4d4d', '#4fd18a', '#5fb0ff', '#ffd25a'][i % 4], 2)).join('') + P('M20 74h280', '', ' stroke="#d9c27a" stroke-width="3"'),
    solar: () => P('M60 140l40-100h160l-40 100Z', '#1d3f8f') + P('M93 57h161M86 74h161M79 91h161M72 108h161M66 124h161M140 40l-40 100M180 40l-40 100M220 40l-40 100', '', ' stroke="#8fb3ff" stroke-width="1.5"'),
    kit: () => R(70, 50, 180, 100, '#2b6fe0', 6) + P('M70 50l30-24h180l-30 24Z', '#5b8cff') + P('M250 50l30-24v100l-30 24Z', '#1d4f99') + R(96, 74, 50, 36, '#1b2233', 3) + Ci(196, 92, 18, '#ffd25a'),
    gear: () => Ci(130, 90, 46, '#5b606c') + Ci(130, 90, 18, '#2b2f3a') + Array.from({ length: 8 }, (_, i) => `<rect x="122" y="34" width="16" height="16" fill="#5b606c" transform="rotate(${i * 45} 130 90)"/>`).join('') + Ci(214, 70, 26, '#8a909d') + Ci(214, 70, 10, '#2b2f3a') + Array.from({ length: 6 }, (_, i) => `<rect x="208" y="38" width="12" height="12" fill="#8a909d" transform="rotate(${i * 60} 214 70)"/>`).join('')
  };
  function draw(m) { return D[m] ? D[m]() : null; }
  const api = { pick, draw, names: NAMES, motifs: Object.keys(D) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KhoArt = api;
})(typeof window !== 'undefined' ? window : globalThis);
