/* Kho DIY: mô tả tiếng Việt cho từng linh kiện.
   describe(item) trả về { congDung, viecDung, duAn: [..], group, rule }:
     congDung  linh kiện này là gì, làm được gì
     viecDung  thường dùng vào việc gì
     duAn      dự án thực tế có thể làm với nó
   Luật đi từ cụ thể (chip, loại module) đến chung (nhóm). Mô tả là kiến thức chung về loại linh kiện,
   không phải thông số của đúng sản phẩm: thông số xem datasheet của nhà sản xuất.
   Dùng cho bộ quét (mục mới chưa có mô tả) và để bổ sung cho danh mục cũ. */
'use strict';

function fold(s) {
  return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();
}

// [mẫu, nhóm, công dụng, dùng vào việc gì, [dự án...]]
const G = {
  ai: 'AI & thị giác máy', bms: 'BMS & cân bằng pin', car: 'Bo mạch ô tô, xe máy & OBD', sen: 'Cảm biến & đo lường', cnc: 'CNC & tự động hóa',
  mech: 'Cơ khí chính xác', dcdc: 'DC–DC hạ áp/tăng áp', mach: 'DIY chế tạo máy', foc: 'Driver BLDC & điều khiển FOC', step: 'Driver động cơ bước',
  led: 'Driver LED, RGB & ánh sáng', mot: 'Điều khiển động cơ', sol: 'Hàn & sửa chữa điện tử', p3d: 'In 3D & chế tạo nhanh', iot: 'IoT & truyền thông',
  kit: 'Kit DIY & mã nguồn mở', aud: 'Mạch âm thanh, DAC & DSP', prot: 'Mạch bảo vệ & giám sát điện', fn: 'Mạch chức năng & PCB', pv: 'Năng lượng mặt trời & MPPT',
  acdc: 'Nguồn AC–DC & cách ly', pwr: 'Nguồn điện & pin', heat: 'Nhiệt & gia nhiệt', disp: 'OLED, TFT, E-Ink & HMI', plc: 'PLC mini, Modbus & I/O công nghiệp',
  relay: 'Relay, timer & logic điều khiển', rf: 'RF, LoRa, Zigbee & anten', robot: 'Robot & tay máy DIY', chg: 'Sạc pin & USB Power Delivery', meas: 'Thiết bị đo DIY',
  mcu: 'Vi điều khiển & board', comm: 'RS485, CAN, UART & giao tiếp'
};

const RULES = [
  /* ---------- Luật ưu tiên (tên dễ khớp nhầm với luật chung) ---------- */
  [/usb.?c? hub|hub dock|docking/, 'pwr', 'Bộ chia cổng USB (hub/dock): thêm cổng USB, HDMI, mạng, thẻ nhớ từ một cổng USB-C.', 'Mở rộng cổng cho máy tính, Raspberry Pi, máy tính bảng.', ['Góc làm việc gọn một dây', 'Nối Raspberry Pi với nhiều thiết bị', 'Trạm nạp code nhiều bo cùng lúc']],
  [/si5351|clock generator|tcxo/, 'fn', 'Mạch tạo xung nhịp/tần số lập trình được (tới hàng trăm MHz).', 'Tạo tần số cho máy thu phát radio, đồng hồ cho mạch số, máy phát tín hiệu.', ['Máy phát tín hiệu RF đơn giản', 'Bộ dao động cho radio nghiệp dư', 'Nguồn xung nhịp cho FPGA']],
  [/ups hat|\bups\b/, 'pwr', 'Module UPS mini: giữ điện cho thiết bị khi mất điện bằng pin dự phòng.', 'Giữ modem, camera, Raspberry Pi chạy khi cúp điện.', ['UPS cho modem Wi-Fi', 'Nguồn dự phòng camera an ninh', 'Giữ Raspberry Pi chạy khi cúp điện']],
  [/scd4|\bco2\b|ndir|stcc4/, 'sen', 'Cảm biến đo nồng độ khí CO2 trong không khí.', 'Theo dõi độ thông thoáng phòng, nhà kính, chuồng trại.', ['Máy báo phòng ngột ngạt cần mở cửa', 'Nhà kính tự bơm CO2', 'Quạt thông gió tự bật theo CO2']],
  [/thermal (usb )?camera|thermal imag|lepton|purethermal|camera nhiet|mlx90640|amg88/, 'sen', 'Camera/cảm biến ảnh nhiệt: thấy được nhiệt độ của cả vùng dưới dạng hình ảnh.', 'Tìm điểm nóng trên mạch, tủ điện, đường ống; phát hiện người, thú trong bóng tối.', ['Camera nhiệt giá rẻ tìm chỗ rò nhiệt', 'Kiểm tra tủ điện, mối nối quá nóng', 'Phát hiện người trong đêm']],
  [/e[- ]?paper|e[- ]?ink|\bepd\b|ssd1680|uc8151|il0373/, 'disp', 'Màn hình giấy điện tử (e-paper): giữ hình khi mất điện, đọc rõ dưới nắng, rất tiết kiệm pin.', 'Hiển thị thông tin ít thay đổi: lịch, thời tiết, nhãn giá, bảng tên.', ['Lịch, thời tiết treo tường chạy pin nhiều tháng', 'Nhãn giá điện tử', 'Bảng tên phòng họp']],
  [/multimeter|van nang/, 'meas', 'Đồng hồ vạn năng: đo điện áp, dòng, điện trở, tụ, thông mạch (loại cao cấp kèm hiện sóng).', 'Dụng cụ cơ bản để kiểm tra, sửa chữa mạch điện.', ['Kiểm tra pin, ổ cắm, dây điện', 'Sửa đồ điện gia dụng', 'Đo kiểm khi lắp mạch DIY']],
  [/hot ?plate|ban gia nhiet|preheat/, 'sol', 'Bàn nhiệt hàn SMD / bàn sấy mạch.', 'Hàn mạch linh kiện dán, làm nóng mạch trước khi khò.', ['Hàn mạch LED nhôm', 'Hàn mạch SMD nhỏ', 'Tháo LED khỏi bo nhôm']],
  [/(rs232|rs485|serial).*(ethernet|tcp)|serial (to )?ethernet/, 'comm', 'Bộ chuyển cổng nối tiếp (RS232/RS485) sang mạng Ethernet.', 'Đưa thiết bị công nghiệp, đồng hồ, PLC đời cũ lên mạng LAN/Internet.', ['Đọc đồng hồ điện Modbus qua mạng', 'Điều khiển máy cũ có cổng COM từ xa', 'Gom dữ liệu cảm biến RS485 về máy chủ']],
  [/^(?!.*(oled|e-?paper|e-?ink|tft|ili9|st77|ssd13|sh110|gc9a01|nextion|dgus|1602|2004|12864|hmi)).*((display|screen|lcd).*(inch|")|(inch|").*(display|screen|lcd))/, 'disp', 'Màn hình (thường có cảm ứng) cho máy tính nhúng hoặc vi điều khiển.', 'Làm giao diện điều khiển, ki-ốt, bảng thông tin.', ['Bảng điều khiển nhà thông minh', 'Ki-ốt tra cứu', 'Màn hình giám sát máy móc']],
  [/ventuno|uno q\b|qualcomm|rk35\d\d|rk1828|beaglebone|unihiker|jetson|\borin\b/, 'ai', 'Máy tính nhúng có bộ xử lý AI, chạy Linux, kèm cổng camera, mạng, chân điều khiển.', 'Xử lý camera và AI ngay trên thiết bị: nhận dạng, robot, trợ lý giọng nói.', ['Robot nhận dạng vật thể', 'Camera đếm người, đếm xe', 'Trợ lý AI chạy tại chỗ không cần Internet']],
  [/gps|gnss|rtk|zed-f9|mosaic/, 'iot', 'Module định vị vệ tinh GPS/GNSS: cho biết vị trí, tốc độ, giờ chuẩn (loại RTK chính xác tới cm).', 'Định vị xe, theo dõi lộ trình, robot ngoài trời, đo đạc.', ['Thiết bị định vị chống trộm xe máy', 'Máy cắt cỏ, máy phun tự hành RTK', 'Đo đạc đất đai chính xác']],
  [/i2c (multiplexer|adapter|hub)|qwiic adapter/, 'comm', 'Mạch chia/chuyển bus I2C.', 'Nối nhiều cảm biến I2C trùng địa chỉ hoặc khác chuẩn đầu nối.', ['Trạm nhiều cảm biến cùng loại', 'Nối module Gravity với Qwiic', 'Mở rộng hệ cảm biến']],
  [/cap nhiet|thermocouple/, 'heat', 'Mạch đọc cặp nhiệt điện (thermocouple loại K), đo được nhiệt độ rất cao tới hàng trăm độ C.', 'Đo nhiệt độ lò nung, mỏ hàn, lò nướng, ống xả.', ['Bộ điều khiển lò reflow hàn mạch', 'Đo nhiệt lò nướng bánh, lò gốm', 'Đồng hồ nhiệt độ ống xả xe máy']],
  [/dong dien/, 'sen', 'Cảm biến dòng điện: đo dòng chạy qua dây để biết thiết bị tiêu thụ bao nhiêu.', 'Đo dòng, công suất; bảo vệ quá dòng; theo dõi điện năng.', ['Theo dõi điện tiêu thụ máy bơm, tủ lạnh', 'Cắt động cơ khi kẹt', 'Đồng hồ đo dòng xả pin']],
  [/do cap mang|cable tester|cable tracker/, 'meas', 'Máy kiểm tra, dò dây cáp mạng.', 'Kiểm tra dây LAN bấm đúng chưa, tìm dây trong bó cáp.', ['Bấm và kiểm tra dây mạng nhà', 'Dò dây trong tủ mạng', 'Sửa mạng văn phòng']],
  /* ---------- AI & thị giác máy ---------- */
  [/jetson|\borin\b/, 'ai', 'Máy tính nhúng có GPU NVIDIA, chạy được mô hình AI nhận dạng ảnh, video theo thời gian thực ngay trên thiết bị.', 'Xử lý camera bằng AI không cần máy chủ: nhận dạng vật thể, người, biển số; làm "bộ não" cho robot và xe tự hành.', ['Xe tự hành mini bám làn và tránh vật cản bằng camera', 'Camera đếm người, đếm xe ra vào cổng', 'Máy phân loại nông sản (trái cây, hạt) theo màu và kích thước']],
  [/hailo|coral|edge ?tpu|\btpu\b|ai accelerator|npu accelerator|m\.2 accelerator|ai hat\b/, 'ai', 'Chip tăng tốc AI gắn thêm vào máy tính nhỏ (thường là Raspberry Pi hoặc PC), giúp chạy mô hình nhận dạng ảnh nhanh gấp nhiều lần CPU.', 'Nâng cấp Raspberry Pi thành máy xử lý camera AI: phát hiện người, vật thể, đếm, theo dõi chuyển động.', ['Camera an ninh tự nhận ra người lạ và gửi cảnh báo điện thoại', 'Bộ đếm khách vào cửa hàng', 'Máy soi lỗi sản phẩm trên băng chuyền']],
  [/huskylens/, 'ai', 'Camera AI có sẵn các chức năng nhận khuôn mặt, màu, vạch kẻ, thẻ tag, vật thể; bấm nút để "dạy" mà không cần lập trình AI.', 'Gắn vào Arduino, micro:bit, ESP32 qua UART/I2C để robot "nhìn" được: bám vạch, đi theo người, phân loại theo màu.', ['Robot bám vạch và đọc biển chỉ dẫn', 'Khóa cửa nhận khuôn mặt cho phòng học', 'Cánh tay robot nhặt vật theo màu']],
  [/openmv|k210|k230|maix|maixcam|vision sensor|ai vision|ai camera|vision recognition/, 'ai', 'Camera có bộ xử lý riêng, lập trình bằng MicroPython/Python để xử lý ảnh ngay trên bo (nhận màu, mã QR, khuôn mặt, mô hình AI nhỏ).', 'Cho robot và máy móc khả năng nhìn: tìm vật, đọc mã, đếm, kiểm tra sản phẩm mà không cần máy tính.', ['Máy phân loại viên kẹo, linh kiện theo màu', 'Robot nhặt bóng tự tìm mục tiêu', 'Đầu đọc mã QR cho cửa ra vào']],
  [/oak-d|stereo (3d|camera|vision)|depth camera|tof camera|3d vision|slam camera/, 'ai', 'Camera đo được khoảng cách tới từng điểm ảnh (ảnh chiều sâu), nhiều loại có sẵn chip AI.', 'Giúp robot đo khoảng cách, dựng bản đồ 3D, tránh vật cản và gắp đồ chính xác.', ['Robot hút bụi tự dựng bản đồ phòng', 'Cánh tay robot gắp vật dựa vào ảnh 3D', 'Máy đo thể tích hộp, kiện hàng']],
  [/rk3588|rock ?5|orange pi|khadas|luckfox|licheerv|rk1106|rdk|sipeed/, 'ai', 'Máy tính nhúng chạy Linux, có NPU (bộ xử lý AI) để chạy mô hình nhận dạng, kèm cổng camera, mạng, USB.', 'Thay máy tính nhỏ cho các dự án cần AI, video, máy chủ mini, robot thông minh.', ['Đầu ghi camera AI tại nhà', 'Máy chủ mini Home Assistant kèm nhận dạng người', 'Bộ não cho robot chạy ROS 2']],
  [/raspberry pi (hq )?camera|ai camera|camera module|ov2640|ov5640|camera board|esp32-s3.*camera|esp32.?cam/, 'ai', 'Module camera chụp ảnh và quay video, nối với vi điều khiển hoặc máy tính nhúng.', 'Thêm "mắt" cho thiết bị: giám sát, chụp ảnh định kỳ, truyền hình ảnh qua Wi-Fi, nhận dạng ảnh.', ['Camera Wi-Fi xem chuồng gà, vườn rau từ xa', 'Máy chụp ảnh tua nhanh cây lớn', 'Chuông cửa có hình']],
  [/microphone array|respeaker|voice recognition|offline voice|speech/, 'ai', 'Bo micro/nhận giọng nói, nghe lệnh tiếng nói và gửi kết quả cho vi điều khiển.', 'Điều khiển thiết bị bằng giọng nói, thu âm, định hướng nguồn âm.', ['Bật tắt đèn quạt bằng giọng nói', 'Loa trợ lý ảo tự làm', 'Robot quay đầu về phía người gọi']],
  [/license plate/, 'ai', 'Camera AI chuyên đọc biển số xe.', 'Quản lý xe ra vào: tự đọc biển số, mở cổng, lưu lịch sử.', ['Barie bãi giữ xe tự mở khi đọc đúng biển số', 'Sổ ghi xe ra vào nhà xưởng', 'Cảnh báo xe lạ đỗ trước cổng']],
  [/facial|face recognition/, 'ai', 'Bo/camera nhận dạng khuôn mặt, so khớp với danh sách người đã lưu.', 'Chấm công, mở cửa, nhận biết người quen hay người lạ.', ['Máy chấm công bằng khuôn mặt', 'Khóa cửa nhận mặt', 'Camera cảnh báo người lạ']],
  [/qr recognition|qr code|barcode/, 'ai', 'Module đọc mã QR, mã vạch và gửi nội dung qua UART/USB.', 'Đọc mã sản phẩm, vé, thẻ để kiểm soát, đếm và tra cứu.', ['Cửa soát vé bằng mã QR', 'Máy đếm và ghi sổ hàng nhập kho', 'Tủ đồ mở bằng mã QR']],
  [/gesture/, 'ai', 'Cảm biến/module nhận cử chỉ tay (vẫy, xoay, kéo).', 'Điều khiển thiết bị không chạm bằng cử chỉ.', ['Đèn bàn bật tắt bằng vẫy tay', 'Điều khiển nhạc bằng cử chỉ', 'Vòi nước, thùng rác không chạm']],
  [/defect detection|visual inspection/, 'ai', 'Module camera AI phát hiện lỗi bề mặt sản phẩm.', 'Kiểm tra chất lượng tự động trên dây chuyền.', ['Máy loại sản phẩm lỗi trên băng chuyền', 'Kiểm tra mối hàn PCB', 'Phân loại gạch, gỗ theo vết nứt']],
  [/gimbal/, null, 'Bộ điều khiển gimbal: giữ camera hoặc cảm biến luôn cân bằng bằng động cơ và cảm biến nghiêng.', 'Chống rung cho camera, giữ hướng ăng-ten hoặc cảm biến.', ['Tay cầm chống rung điện thoại', 'Gimbal camera cho drone', 'Bệ xoay theo dõi vật thể']],

  /* ---------- Cảm biến ---------- */
  [/npk|phan tich dat|dat 4 thong so|soil .*(ph|ec)/, 'sen', 'Cảm biến phân tích đất: đo độ ẩm, nhiệt độ, pH, độ dẫn điện hoặc đạm-lân-kali (NPK), thường ra RS485 Modbus.', 'Biết đất thiếu gì để bón phân và tưới đúng; nông nghiệp thông minh.', ['Vườn sầu riêng, cà phê đo đất gửi lên điện thoại', 'Hệ thống tưới và châm phân tự động', 'Trạm quan trắc đất cho hợp tác xã']],
  [/\bph\b|turbidity|do duc|\borp\b|clo du|chlorine|amoni|ammonia|conductivity|\btds\b|tao lam|algae|diep luc|chlorophyll|water quality|chat luong nuoc|do dan dien/, 'sen', 'Cảm biến chất lượng nước (pH, độ dẫn điện/TDS, độ đục, ORP, clo, amoni, tảo…), loại công nghiệp thường ra RS485 Modbus.', 'Theo dõi nước ao nuôi, bể thủy canh, nước sinh hoạt, nước thải; tự động châm hóa chất.', ['Giám sát ao nuôi tôm cá báo về điện thoại', 'Bể thủy canh tự chỉnh pH và dinh dưỡng', 'Trạm đo chất lượng nước giếng, nước máy']],
  [/weather (sensor|station)|khi tuong|anemometer|wind speed|toc do gio/, 'sen', 'Cảm biến/trạm khí tượng: đo gió, mưa, nhiệt độ, độ ẩm, áp suất, ánh sáng.', 'Theo dõi thời tiết tại chỗ cho nông trại, công trình, nhà kính.', ['Trạm thời tiết sân vườn gửi dữ liệu lên web', 'Tự đóng mái che khi gió to, mưa', 'Cảnh báo sương muối cho vườn cây']],
  [/fingerprint|van tay/, 'sen', 'Cảm biến vân tay: lưu và nhận dạng dấu vân tay, giao tiếp UART.', 'Mở khóa, chấm công, xác thực người dùng bằng vân tay.', ['Khóa cửa vân tay tự làm', 'Máy chấm công vân tay', 'Két sắt mở bằng vân tay']],
  [/force sensor|tactile|\bfsr\b|cam bien luc|ap luc xuc giac|flexible potentiometer|bien tro mem/, 'sen', 'Cảm biến lực/áp lực mỏng (FSR, ma trận xúc giác) hoặc biến trở mềm xác định vị trí chạm.', 'Đo lực nhấn, phát hiện có người ngồi, làm nút bấm mỏng, tay robot cảm nhận lực.', ['Thảm báo có người bước lên', 'Tay gắp robot biết lực bóp', 'Ghế báo người ngồi quá lâu']],
  [/hcho|formaldehyde|carbon monoxide|\bco sensor|electrochemical co/, 'sen', 'Cảm biến khí độc (formaldehyde, CO) loại điện hóa, chính xác hơn cảm biến MQ.', 'Đo khí độc trong nhà mới sơn, gara, bếp than.', ['Máy đo formaldehyde nhà mới', 'Báo khí CO trong gara, phòng kín', 'Quạt hút tự bật khi có khí độc']],
  [/liquid level|muc chat long/, 'sen', 'Cảm biến mức chất lỏng (siêu âm, không tiếp xúc hoặc phao).', 'Biết bồn đầy hay cạn để bơm, cảnh báo.', ['Bơm nước tự ngắt khi bồn đầy', 'Đo mức dầu, mức nước bồn chứa', 'Báo bồn nước mái nhà sắp cạn']],
  [/max3010|pulse oxi|heart rate|spo2/, 'sen', 'Cảm biến quang đo nhịp tim và nồng độ oxy trong máu (SpO2) khi đặt ngón tay lên.', 'Đo nhịp tim, SpO2 cho thiết bị sức khỏe tự làm (không thay thế thiết bị y tế).', ['Máy đo nhịp tim, SpO2 hiển thị trên OLED', 'Vòng đeo tay theo dõi nhịp tim gửi lên điện thoại', 'Thiết bị theo dõi giấc ngủ']],
  [/soil moisture|do am dat/, 'sen', 'Cảm biến độ ẩm đất (loại điện dung bền hơn loại điện trở).', 'Biết đất khô hay ướt để tưới đúng lúc.', ['Hệ thống tưới cây tự động', 'Chậu cây báo khát nước', 'Vườn rau tưới theo độ ẩm qua Wi-Fi']],
  [/water flow|flow sensor|flow meter/, 'sen', 'Cảm biến lưu lượng nước: đếm xung theo lượng nước chảy qua.', 'Đo lượng nước dùng, phát hiện rò rỉ, định lượng nước.', ['Đồng hồ nước thông minh', 'Máy rót nước đúng thể tích', 'Báo vòi nước quên khóa']],
  [/max31865|pt100|pt1000|rtd/, 'heat', 'Cảm biến/mạch đọc nhiệt điện trở bạch kim (PT100), chính xác và ổn định.', 'Đo nhiệt độ chính xác trong lò, bồn, máy công nghiệp.', ['Bộ điều nhiệt lò sấy chính xác', 'Đo nhiệt nồi nấu bia', 'Ghi nhiệt độ kho lạnh']],
  [/water level|liquid level|float switch|rain sensor|water leak sensor/, 'sen', 'Cảm biến mức nước hoặc phát hiện nước.', 'Biết bồn đầy hay cạn, phát hiện mưa hoặc nước tràn.', ['Bơm nước tự ngắt khi bồn đầy', 'Báo nước tràn sàn nhà', 'Mái che tự đóng khi mưa']],
  [/mlx90614|ir temperature|infrared temp|non-contact temp|thermal imag|thermal (usb )?camera|lepton|purethermal|camera nhiet|mlx90640|amg88/, 'sen', 'Cảm biến nhiệt độ hồng ngoại: đo nhiệt độ vật từ xa không cần chạm (loại ma trận cho ra ảnh nhiệt).', 'Đo nhiệt độ vật nóng, động cơ, người; tìm điểm nóng trên mạch điện.', ['Súng đo nhiệt độ tự làm', 'Camera nhiệt giá rẻ tìm chỗ rò nhiệt', 'Cảnh báo động cơ, ổ bi quá nóng']],
  [/vl53|tmf88|time.of.flight|\btof\b/, 'sen', 'Cảm biến đo khoảng cách bằng tia laser hồng ngoại (ToF), chính xác tới milimet, đo được vài cm đến vài mét.', 'Đo khoảng cách, phát hiện vật, đếm người qua cửa, tránh vật cản cho robot.', ['Robot tránh vật cản', 'Thước đo laser bỏ túi', 'Đếm người ra vào phòng']],
  [/lidar|tfmini|ld06|rplidar/, 'sen', 'Cảm biến LiDAR đo khoảng cách bằng tia laser; loại quay 360° quét được bản đồ xung quanh.', 'Đo xa chính xác, dựng bản đồ, giúp robot định vị và tránh vật cản.', ['Robot tự hành SLAM tự vẽ bản đồ nhà', 'Đo mực nước, khoảng cách xa cho drone', 'Hệ thống cảnh báo xe lùi']],
  [/hc-sr04|ultrasonic(?! clean)|sieu am/, 'sen', 'Cảm biến siêu âm đo khoảng cách bằng sóng âm dội lại, khoảng 2 cm đến vài mét.', 'Đo khoảng cách, đo mức nước trong bồn, phát hiện vật cản.', ['Đo mực nước bồn và báo đầy', 'Robot tránh vật cản', 'Cảm biến lùi xe cho gara']],
  [/mmwave|24ghz|radar|rcwl|presence/, 'sen', 'Cảm biến radar vi sóng phát hiện người, cả khi người đứng yên (loại mmWave) hoặc khi chuyển động.', 'Bật tắt đèn, điều hòa theo người có mặt; phát hiện chuyển động xuyên vách mỏng.', ['Đèn hành lang tự bật khi có người', 'Phòng tắm tự tắt quạt khi không còn ai', 'Báo động có người đột nhập']],
  [/\bpir\b|hc-sr501|motion sensor/, 'sen', 'Cảm biến hồng ngoại thụ động (PIR) phát hiện người hoặc thú di chuyển.', 'Bật đèn, kích hoạt camera, báo trộm khi có người đi qua.', ['Đèn cầu thang tự bật', 'Chuông báo khách vào cửa hàng', 'Camera bẫy ảnh động vật']],
  [/mpu6050|mpu9250|icm2|icm4|lsm6|bno0|bmi|adxl|accelerometer|gyro|\bimu\b|dof|nine-axis/, 'sen', 'Cảm biến quán tính (IMU): đo gia tốc, tốc độ quay và (loại 9 trục) hướng từ trường.', 'Đo nghiêng, rung, chuyển động; giữ thăng bằng cho robot, drone; đếm bước.', ['Xe hai bánh tự cân bằng', 'Thiết bị báo té ngã cho người già', 'Đo rung động cơ, máy bơm']],
  [/qmc5883|hmc5883|compass|magnetometer|tmag|hall effect|drv5011|hall sensor(?! bldc)|ah3144|a3144/, 'sen', 'Cảm biến từ trường (Hall/la bàn): phát hiện nam châm hoặc đo hướng Bắc.', 'Đếm vòng quay, phát hiện cửa đóng mở, đo hướng cho robot và la bàn điện tử.', ['Đồng hồ tốc độ xe đạp', 'Báo cửa mở bằng nam châm', 'La bàn điện tử cho robot']],
  [/as5600|rotary encoder|magnetic encoder|position sensor/, 'sen', 'Cảm biến góc quay bằng nam châm, đo chính xác vị trí trục mà không cần tiếp xúc.', 'Đo góc trục động cơ, núm xoay, khớp robot.', ['Biến động cơ bước thành vòng kín', 'Khớp cánh tay robot biết góc', 'Núm xoay điều khiển âm lượng']],
  [/hx711|load cell/, 'sen', 'Mạch khuếch đại cho cảm biến lực (load cell), dùng để đo khối lượng.', 'Làm cân điện tử, đo lực kéo, lực nén.', ['Cân điện tử nhà bếp', 'Cân tổ ong, cân bao lúa báo qua điện thoại', 'Máy đo lực kéo dây, lực bám']],
  [/bme280|bme680|bme688|bmp|baro|pressure|lps2|ms5611|dps310/, 'sen', 'Cảm biến áp suất không khí (một số loại đo thêm nhiệt độ, độ ẩm, khí).', 'Đo thời tiết, tính độ cao, theo dõi môi trường.', ['Trạm thời tiết mini', 'Đồng hồ đo độ cao cho leo núi, drone', 'Báo trời sắp mưa theo áp suất giảm']],
  [/\bdht|\baht|\bsht|\bhtu|si70|hdc10|humidity|do am/, 'sen', 'Cảm biến nhiệt độ và độ ẩm không khí.', 'Theo dõi nhiệt độ, độ ẩm phòng, kho, chuồng trại, nhà nấm.', ['Máy ấp trứng tự giữ nhiệt ẩm', 'Nhà nấm tự phun sương', 'Báo ẩm cho kho chứa hàng']],
  [/scd4|co2|ndir/, 'sen', 'Cảm biến đo nồng độ khí CO2 trong không khí.', 'Theo dõi độ thông thoáng phòng, nhà kính, chuồng trại.', ['Máy báo phòng ngột ngạt cần mở cửa', 'Nhà kính tự bơm CO2', 'Quạt thông gió tự bật theo CO2']],
  [/pm2\.?5|particulate|dust sensor|pms5003|sds011|air quality|voc|sgp/, 'sen', 'Cảm biến chất lượng không khí: bụi mịn PM2.5/PM10 hoặc khí hữu cơ.', 'Đo ô nhiễm không khí trong nhà, ngoài trời.', ['Máy đo bụi mịn báo lên điện thoại', 'Máy lọc không khí tự bật', 'Trạm quan trắc không khí khu phố']],
  [/\bmq-?\d|gas sensor|smoke sensor/, 'sen', 'Cảm biến khí gas, khói, cồn (loại MQ).', 'Phát hiện rò gas, khói, hơi cồn.', ['Báo rò gas nhà bếp, tự ngắt van', 'Báo cháy khói', 'Máy thổi nồng độ cồn đơn giản']],
  [/tcs3|as734|color sensor|colou?r .*sensor|spectral|pho anh sang|cam bien mau/, 'sen', 'Cảm biến màu: đo cường độ các dải màu của ánh sáng phản xạ.', 'Nhận màu vật, phân loại theo màu, đo màu ánh sáng.', ['Máy phân loại kẹo, hạt theo màu', 'Bút dò màu cho người khiếm thị', 'Đèn tự chỉnh màu theo môi trường']],
  [/\blux\b|tsl2|veml|max44009|bh1750|light sensor|ambient light|uva|\buv\b|ltr3/, 'sen', 'Cảm biến cường độ ánh sáng (lux) hoặc tia UV.', 'Tự chỉnh độ sáng, bật đèn khi trời tối, đo nắng.', ['Đèn sân tự bật lúc chạng vạng', 'Rèm cửa tự kéo theo nắng', 'Máy đo chỉ số UV']],
  [/acs7|ina2|current sensor|current monitor|power monitor|shunt|non-invasive current|\bct sensor|sct-013/, 'sen', 'Cảm biến dòng điện (và công suất): đo dòng chạy qua dây để biết thiết bị tiêu thụ bao nhiêu.', 'Đo dòng, công suất của pin, động cơ, tải; bảo vệ quá dòng; theo dõi điện năng.', ['Đồng hồ đo dòng xả pin xe điện', 'Theo dõi điện tiêu thụ tủ lạnh, máy bơm', 'Cắt động cơ khi kẹt (dòng tăng)']],
  [/pzem|energy meter|power meter/, 'meas', 'Module đo điện năng: điện áp, dòng, công suất, số điện (kWh), gửi dữ liệu qua UART/RS485.', 'Theo dõi điện tiêu thụ trong nhà, xưởng; tính tiền điện từng máy.', ['Đồng hồ điện thông minh xem trên điện thoại', 'Đo hiệu suất hệ điện mặt trời', 'Cảnh báo quá tải ổ cắm']],
  [/ds18b20/, 'sen', 'Cảm biến nhiệt độ số một dây, có loại đầu dò inox chống nước.', 'Đo nhiệt độ nước, đất, tủ, nhiều điểm trên một dây.', ['Đo nhiệt độ hồ cá, bể thủy canh', 'Tủ ủ sữa chua, ủ men tự giữ nhiệt', 'Đo nhiệt nhiều phòng trên một dây']],
  [/max6675|max31855|max31856|thermocouple|k-type/, 'heat', 'Mạch đọc cặp nhiệt điện (thermocouple loại K), đo được nhiệt độ rất cao tới hàng trăm độ C.', 'Đo nhiệt độ lò nung, mỏ hàn, lò nướng, ống xả.', ['Bộ điều khiển lò reflow hàn mạch', 'Đo nhiệt lò nướng bánh, lò gốm', 'Đồng hồ nhiệt độ ống xả xe máy']],
  [/\bntc\b|thermistor/, 'heat', 'Cảm biến nhiệt điện trở NTC: điện trở thay đổi theo nhiệt độ, rẻ và nhỏ.', 'Đo nhiệt độ pin, tản nhiệt, phòng; làm ngưỡng bật quạt hoặc relay.', ['Bật quạt tản nhiệt khi nóng', 'Bảo vệ pin khi sạc quá nóng', 'Nhiệt kế đơn giản']],
  [/piezo|vibration sensor|knock/, 'sen', 'Cảm biến rung/gõ (gốm áp điện): tạo tín hiệu khi bị rung hay bị gõ.', 'Phát hiện va đập, rung lắc, tiếng gõ.', ['Trống điện tử tự làm', 'Báo động có người phá cửa', 'Đếm số lần máy rung']],
  [/capacitive proximity|proximity|vcnl|apds99/, 'sen', 'Cảm biến tiệm cận: phát hiện vật ở gần mà không chạm.', 'Phát hiện vật, đếm sản phẩm, công tắc không chạm.', ['Máy đếm sản phẩm trên băng chuyền', 'Máy rửa tay tự động', 'Phát hiện mức hạt trong phễu']],
  [/qtr|reflectance|line sensor|tcrt|line tracking|edge detection/, 'sen', 'Cảm biến hồng ngoại phản xạ: phân biệt vạch đen trắng hoặc mép bàn.', 'Cho robot bám vạch, phát hiện mép bàn, đếm vạch mã hóa.', ['Robot dò line thi đấu', 'Robot không rơi khỏi bàn', 'Đếm vòng quay bằng vạch đen trắng']],
  [/tmp1|temperature sensor|nhiet do/, 'sen', 'Cảm biến nhiệt độ số độ chính xác cao.', 'Đo nhiệt độ môi trường, thiết bị, ghi dữ liệu nhiệt.', ['Nhiệt kế phòng ghi lịch sử', 'Giám sát nhiệt độ tủ thuốc', 'Cảnh báo tủ điện quá nóng']],

  /* ---------- Vi điều khiển & board ---------- */
  [/esp32-p4/, 'mcu', 'Vi điều khiển ESP32-P4 mạnh của Espressif, hỗ trợ camera MIPI, màn hình lớn, USB tốc độ cao (Wi-Fi qua chip phụ).', 'Làm thiết bị có màn hình cảm ứng, camera, xử lý ảnh và giao diện đẹp.', ['Màn hình điều khiển nhà thông minh', 'Chuông cửa có camera và màn hình', 'Máy quét mã QR có màn hình']],
  [/esp32-s3/, 'mcu', 'Bo vi điều khiển ESP32-S3: Wi-Fi + Bluetooth LE, nhân kép, hỗ trợ tăng tốc AI nhỏ, USB gốc.', 'Làm thiết bị IoT, camera Wi-Fi, nhận giọng nói, bàn phím/chuột USB, màn hình cảm ứng.', ['Camera Wi-Fi xem từ xa', 'Loa trợ lý giọng nói tự làm', 'Bảng điều khiển nhà thông minh có màn hình']],
  [/esp32-c6|esp32-h2|esp32-c5/, 'mcu', 'Bo vi điều khiển ESP32 đời mới có Wi-Fi 6 và/hoặc Zigbee, Thread, Matter, Bluetooth LE.', 'Làm thiết bị nhà thông minh chuẩn Matter/Zigbee, cảm biến pin lâu.', ['Công tắc thông minh chạy Matter', 'Cảm biến cửa Zigbee chạy pin', 'Cầu nối Zigbee sang Wi-Fi']],
  [/esp32-c3|esp32-s2|esp32-c2/, 'mcu', 'Bo vi điều khiển ESP32 nhỏ gọn, giá rẻ, có Wi-Fi (và Bluetooth LE ở C3).', 'Thiết bị IoT nhỏ: đọc cảm biến, bật tắt relay, gửi dữ liệu lên mạng.', ['Ổ cắm Wi-Fi hẹn giờ', 'Cảm biến nhiệt độ gửi lên điện thoại', 'Đèn LED RGB điều khiển qua Wi-Fi']],
  [/esp8266|esp8285|nodemcu|esp-01|wemos d1/, 'mcu', 'Bo vi điều khiển Wi-Fi ESP8266 giá rẻ, phổ biến cho IoT.', 'Đưa thiết bị lên mạng Wi-Fi: điều khiển relay, đọc cảm biến, web server nhỏ.', ['Công tắc đèn Wi-Fi', 'Trạm đo nhiệt ẩm gửi dữ liệu lên web', 'Điều khiển cửa cuốn bằng điện thoại']],
  [/esp32|tinypico|nanos3|omgs3|edges3/, 'mcu', 'Bo vi điều khiển ESP32 có Wi-Fi và Bluetooth, nhiều chân, lập trình bằng Arduino, MicroPython hoặc ESP-IDF.', 'Làm thiết bị IoT, điều khiển từ xa qua điện thoại, đọc cảm biến và điều khiển động cơ, relay.', ['Hệ thống tưới cây qua Wi-Fi', 'Đồng hồ thời tiết màn hình OLED', 'Điều khiển máy bơm, đèn trong nhà bằng điện thoại']],
  [/rp2350|rp2040|pico|core2350|inventor 2350/, 'mcu', 'Bo vi điều khiển chip Raspberry Pi RP2040/RP2350: rẻ, nhanh, có khối PIO tạo giao tiếp tùy ý, lập trình C/C++ hoặc MicroPython.', 'Học lập trình, điều khiển LED, động cơ, bàn phím USB, đọc cảm biến; bản W có Wi-Fi.', ['Bàn phím cơ, bàn điều khiển game tự làm', 'Đèn LED WS2812 hiệu ứng', 'Bộ ghi dữ liệu cảm biến']],
  [/arduino opta/, 'plc', 'PLC công nghiệp nhỏ của Arduino, lập trình bằng Arduino hoặc ngôn ngữ PLC (IEC 61131-3), có relay và mạng.', 'Tự động hóa nhỏ trong xưởng, máy móc, nhà kính.', ['Tủ điều khiển bơm tưới nhà kính', 'Điều khiển băng tải nhỏ', 'Giám sát máy qua mạng']],
  [/arduino (uno|nano|mega|leonardo|micro)|uno r[34]|atmega|pro mini|nano esp32|redboard/, 'mcu', 'Bo Arduino: vi điều khiển dễ học nhất, cộng đồng lớn, rất nhiều thư viện và hướng dẫn.', 'Học điện tử, làm mẫu thử nhanh: đọc cảm biến, bật relay, điều khiển động cơ, LED.', ['Đèn giao thông mô hình', 'Robot tránh vật cản', 'Hệ thống tưới cây tự động']],
  [/attiny|digispark/, 'mcu', 'Vi điều khiển ATtiny rất nhỏ, ít chân, tốn rất ít điện.', 'Mạch đơn giản, chạy pin lâu: nháy LED, đọc nút, giả lập bàn phím USB.', ['Đèn nháy chạy pin cúc áo', 'Phím tắt USB một nút', 'Hẹn giờ tắt thiết bị']],
  [/stm32|nucleo|blue pill|black pill|gd32|at32/, 'mcu', 'Bo vi điều khiển STM32 (lõi ARM): nhanh, nhiều ngoại vi (ADC, timer, CAN, USB), dùng nhiều trong công nghiệp.', 'Điều khiển động cơ, đo lường nhanh, thiết bị công nghiệp, máy in 3D, drone.', ['Bộ điều khiển động cơ BLDC', 'Máy hiện sóng mini', 'Bộ điều khiển bay drone']],
  [/ch32v|risc-v|wch/, 'mcu', 'Vi điều khiển RISC-V giá rất rẻ (vài nghìn đồng), đủ cho việc điều khiển đơn giản.', 'Mạch số lượng lớn giá thấp, thay Arduino trong sản phẩm nhỏ.', ['Đèn LED hiệu ứng giá rẻ', 'Bộ hẹn giờ, đếm sản phẩm', 'Điều khiển quạt theo nhiệt độ']],
  [/stc8|stc15|stc32|8051/, 'mcu', 'Vi điều khiển STC (họ 8051) giá rẻ, phổ biến trong đồ điện gia dụng Trung Quốc.', 'Học vi điều khiển cơ bản, mạch điều khiển giá thấp.', ['Đồng hồ LED 7 đoạn', 'Bộ hẹn giờ relay', 'Sửa, nạp lại mạch đồ gia dụng']],
  [/nrf52|nrf54/, 'mcu', 'Vi điều khiển Bluetooth LE của Nordic, tiết kiệm pin rất tốt.', 'Thiết bị đeo, cảm biến không dây chạy pin, bàn phím Bluetooth.', ['Bàn phím cơ Bluetooth', 'Vòng đeo tay đếm bước', 'Cảm biến nhiệt độ chạy pin cả năm']],
  [/teensy/, 'mcu', 'Bo vi điều khiển Teensy rất mạnh (600 MHz), mạnh về âm thanh và USB MIDI.', 'Nhạc cụ điện tử, xử lý âm thanh, điều khiển nhanh.', ['Đàn synth tự làm', 'Bàn điều khiển MIDI', 'Hệ thống đèn sân khấu']],
  [/^(?!.*(speaker|audio|amplifier|loa)).*(micro:bit|microbit)/, 'mcu', 'Bo học lập trình micro:bit cho học sinh: có sẵn LED, nút, cảm biến, lập trình kéo thả.', 'Dạy lập trình, STEM cho trẻ em.', ['Trò chơi oẳn tù tì điện tử', 'Xe robot học sinh', 'Máy đếm bước chân']],
  [/pic32|\bpic\b/, 'mcu', 'Bo vi điều khiển PIC của Microchip.', 'Học và làm mạch điều khiển nhúng.', ['Bộ điều khiển động cơ', 'Mạch đo nhiệt độ', 'Đồng hồ số']],
  [/lattepanda|x86/, 'mcu', 'Máy tính x86 cỡ nhỏ chạy Windows/Linux, kèm vi điều khiển.', 'Máy tính nhúng cho robot, kiosk, máy chủ mini.', ['Máy chủ mini tại nhà', 'Ki-ốt màn hình cảm ứng', 'Bộ não robot chạy Windows']],
  [/raspberry pi (5|4|zero|cm)/, 'mcu', 'Máy tính nhỏ Raspberry Pi chạy Linux.', 'Máy chủ mini, trung tâm nhà thông minh, máy chơi game cũ, xử lý camera.', ['Trung tâm Home Assistant', 'Máy chơi game retro', 'Máy chủ lưu ảnh gia đình']],
  [/st-?link|programmer|j-link|debugger/, 'mcu', 'Mạch nạp và gỡ lỗi chương trình cho vi điều khiển.', 'Nạp firmware, chạy từng bước để tìm lỗi chương trình.', ['Nạp firmware cho bo STM32', 'Cứu bo bị lỗi bootloader', 'Gỡ lỗi dự án nhúng']],
  [/ch340|cp210|ft232|usb uart|usb to ttl|usb-ttl/, 'comm', 'Mạch chuyển USB sang UART (TTL): cho máy tính nói chuyện với vi điều khiển.', 'Nạp code, đọc log, cấu hình module qua cổng nối tiếp.', ['Nạp code cho ESP-01, Pro Mini', 'Đọc dữ liệu GPS lên máy tính', 'Cấu hình module LoRa, Bluetooth']],
  [/\brtc\b|real time clock|ds3231|ds1307|rv-8803|pcf8563/, 'fn', 'Module đồng hồ thời gian thực: giữ giờ chính xác kể cả khi mất điện (có pin cúc).', 'Hẹn giờ, ghi thời gian cho dữ liệu, đồng hồ.', ['Bộ hẹn giờ tưới cây theo giờ', 'Đồng hồ LED tự làm', 'Máy ghi dữ liệu có thời gian']],
  [/m\.2.*(wi-fi|network)|ax2\d\d|rtl8822/, 'iot', 'Card Wi-Fi/Bluetooth chuẩn M.2 cho máy tính nhỏ.', 'Thêm Wi-Fi tốc độ cao cho máy tính nhúng, mini PC.', ['Nâng cấp Wi-Fi 6 cho mini PC', 'Router tự làm', 'Robot có Wi-Fi tốc độ cao']],
  [/gp8403|\bdac\b.*i2c|i2c dac/, 'fn', 'Mạch chuyển số sang tương tự (DAC): xuất điện áp điều khiển 0-5V/0-10V.', 'Điều khiển biến tần, đèn dimmer 0-10V, van tỉ lệ từ vi điều khiển.', ['Điều tốc biến tần qua 0-10V', 'Dimmer đèn LED công nghiệp', 'Nguồn áp điều chỉnh bằng số']],

  /* ---------- IoT / RF ---------- */
  [/lorawan|lora gateway/, 'iot', 'Cổng LoRaWAN: nhận dữ liệu từ nhiều cảm biến LoRa ở xa và đưa lên Internet.', 'Làm mạng cảm biến không dây phủ cả trang trại, khu vườn, tòa nhà.', ['Mạng cảm biến trang trại', 'Thu dữ liệu đồng hồ nước cả xóm', 'Giám sát ao nuôi tôm']],
  [/lora|sx12|ra-0|e22|e32|e220|rfm9|llcc68/, 'rf', 'Module LoRa: truyền dữ liệu không dây rất xa (vài km) với điện năng thấp, tốc độ chậm.', 'Gửi dữ liệu cảm biến, lệnh bật tắt ở khoảng cách xa không cần Wi-Fi hay sim.', ['Báo mực nước ao, ruộng từ xa', 'Điều khiển máy bơm ngoài đồng', 'Nhắn tin không cần sóng điện thoại (Meshtastic)']],
  [/zigbee|cc2530|cc2652|efr32|thread|matter/, 'iot', 'Module/cổng Zigbee, Thread, Matter: chuẩn không dây cho nhà thông minh, nhiều thiết bị nối thành mạng lưới.', 'Kết nối công tắc, cảm biến, đèn thông minh vào Home Assistant hoặc hệ nhà thông minh.', ['Cổng Zigbee cho Home Assistant', 'Cảm biến cửa, nhiệt độ chạy pin', 'Công tắc đèn thông minh']],
  [/hc-05|hc-06|bluetooth serial|bluetooth relay|bluesmirf/, 'iot', 'Module Bluetooth cổ điển truyền dữ liệu nối tiếp (UART) với điện thoại.', 'Điều khiển thiết bị bằng app điện thoại qua Bluetooth.', ['Xe điều khiển bằng điện thoại', 'Bật tắt đèn qua Bluetooth', 'Đọc cảm biến lên app']],
  [/hm-10|\bble\b|beacon|bluetooth le|bluetooth low/, 'iot', 'Module Bluetooth Low Energy tiết kiệm pin.', 'Kết nối thiết bị chạy pin với điện thoại, định vị trong nhà bằng beacon.', ['Móc khóa tìm đồ', 'Cảm biến nhiệt độ BLE', 'Điểm danh bằng beacon']],
  [/nrf24|cc2500|2\.4ghz/, 'rf', 'Module RF 2.4 GHz giá rẻ truyền dữ liệu giữa hai vi điều khiển.', 'Điều khiển từ xa, truyền dữ liệu cảm biến trong vài trăm mét.', ['Tay điều khiển xe, máy bay RC tự làm', 'Mạng cảm biến trong nhà', 'Chuông cửa không dây']],
  [/433|315mhz|868mhz|915mhz|cc1101|si4432|hc-12|rfm69|fsk|ask receiver/, 'rf', 'Module sóng RF tần số thấp (315/433/868 MHz), xuyên tường tốt, truyền xa hơn 2.4 GHz.', 'Điều khiển từ xa cửa cuốn, relay; truyền dữ liệu cảm biến.', ['Remote bật tắt máy bơm', 'Chuông cửa không dây', 'Đọc tín hiệu remote cũ để điều khiển bằng điện thoại']],
  [/antenna|anten\b|ipex|\bsma\b/, 'rf', 'Ăng-ten cho module không dây.', 'Tăng khoảng cách và độ ổn định sóng Wi-Fi, LoRa, GPS.', ['Tăng tầm LoRa ngoài đồng', 'Ăng-ten ngoài cho camera Wi-Fi', 'Thu GPS tốt hơn cho xe']],
  [/hackrf|limesdr|rtl2832|\bsdr\b/, 'rf', 'Máy thu/phát vô tuyến định nghĩa bằng phần mềm (SDR): nghe và phân tích nhiều dải tần trên máy tính.', 'Nghe radio, máy bay, vệ tinh thời tiết; phân tích tín hiệu remote; học về sóng vô tuyến.', ['Thu ảnh vệ tinh thời tiết NOAA', 'Theo dõi máy bay qua ADS-B', 'Phân tích tín hiệu remote 433 MHz']],
  [/ad8318|rf power meter/, 'rf', 'Mạch đo công suất sóng RF.', 'Đo, chỉnh công suất máy phát, ăng-ten.', ['Đo công suất bộ phát LoRa', 'So sánh ăng-ten tự làm', 'Kiểm tra máy phát FM']],
  [/adf4351|signal generator|rf generator/, 'rf', 'Mạch tạo tín hiệu tần số cao.', 'Thử máy thu, đo bộ lọc, học RF.', ['Máy phát tín hiệu thử radio', 'Đo đáp ứng bộ lọc', 'Nguồn tín hiệu cho phòng lab']],
  [/\bgps|gnss|neo-|bn-2|zed-|rtk|lc29|atgm/, 'iot', 'Module định vị vệ tinh GPS/GNSS: cho biết vị trí, tốc độ, giờ chuẩn (loại RTK chính xác tới cm).', 'Định vị xe, theo dõi lộ trình, robot ngoài trời, đồng bộ giờ.', ['Thiết bị định vị chống trộm xe máy', 'Máy cắt cỏ, máy phun tự hành RTK', 'Ghi lộ trình chạy bộ, đạp xe']],
  [/\b4g\b|\blte\b|sim7600|a7670|sim800|gprs|nb-iot|bc95|cellular|sim76/, 'iot', 'Module mạng di động (2G/4G/NB-IoT) dùng sim: nhắn tin, gọi, gửi dữ liệu lên Internet ở nơi không có Wi-Fi.', 'Điều khiển và nhận cảnh báo từ xa qua SMS hoặc Internet di động.', ['Bật máy bơm ngoài ruộng bằng tin nhắn', 'Định vị xe gửi vị trí qua 4G', 'Báo trộm gọi điện vào điện thoại']],
  [/iridium|satcom|rockblock/, 'iot', 'Module liên lạc vệ tinh: gửi tin ngắn từ bất kỳ đâu trên Trái Đất.', 'Gửi dữ liệu ở nơi không có sóng di động: biển, núi, rừng.', ['Phao trôi đo nhiệt độ biển', 'Thiết bị SOS cho người đi rừng', 'Trạm quan trắc vùng xa']],
  [/uwb|dwm/, 'iot', 'Module UWB định vị trong nhà chính xác tới vài chục cm.', 'Định vị người, robot, xe nâng trong nhà xưởng.', ['Robot đi theo người', 'Theo dõi vị trí xe trong kho', 'Định vị cầu thủ trên sân']],
  [/w5500|enc28j60|ethernet module|lan8720/, 'iot', 'Module mạng có dây Ethernet cho vi điều khiển.', 'Đưa thiết bị lên mạng LAN ổn định hơn Wi-Fi.', ['Bộ điều khiển relay qua mạng LAN', 'Đồng hồ đo điện gửi dữ liệu qua dây', 'Máy chủ web nhỏ']],
  [/mqtt|wi-?fi relay|usb wi-fi relay/, 'iot', 'Bo relay điều khiển qua mạng (Wi-Fi/MQTT).', 'Bật tắt thiết bị điện qua điện thoại, hẹn giờ, tích hợp Home Assistant.', ['Bật tắt máy bơm qua điện thoại', 'Cửa cổng mở bằng app', 'Hẹn giờ đèn sân vườn']],
  [/poe/, 'pwr', 'Module PoE: lấy nguồn điện từ dây mạng.', 'Cấp điện và mạng chỉ bằng một sợi cáp LAN cho camera, thiết bị xa.', ['Camera IP chỉ một dây', 'Cảm biến gắn trần dùng PoE', 'Điểm Wi-Fi ngoài sân']],

  /* ---------- Giao tiếp ---------- */
  [/rs232|max3232/, 'comm', 'Module chuyển đổi RS232 (cổng COM) sang mức TTL.', 'Nối vi điều khiển với máy móc, cân điện tử, máy in, thiết bị đời cũ có cổng COM.', ['Đọc số cân điện tử vào máy tính', 'Điều khiển máy chiếu, máy in qua cổng COM', 'Kết nối thiết bị công nghiệp đời cũ']],
  [/rs485|max485|rs-485/, 'comm', 'Module RS485: truyền dữ liệu nối tiếp chống nhiễu, xa tới hơn 1 km bằng 2 dây.', 'Nối vi điều khiển với thiết bị công nghiệp (biến tần, đồng hồ điện, cảm biến Modbus).', ['Đọc đồng hồ điện Modbus', 'Mạng cảm biến nhiều tầng nhà', 'Điều khiển biến tần từ ESP32']],
  [/can fd|mcp251|tja10|sn65hvd|can bus|canopen|\bcan\b/, 'comm', 'Module CAN bus: mạng truyền dữ liệu chống nhiễu dùng trong ô tô, máy công nghiệp.', 'Đọc dữ liệu xe ô tô, nối nhiều bo điều khiển trong máy, robot.', ['Đọc thông số xe qua CAN', 'Nối các khớp robot qua CAN', 'Bảng đồng hồ xe điện tự làm']],
  [/level shift|level convert|ttl level/, 'comm', 'Mạch chuyển mức logic giữa 3.3V và 5V.', 'Nối an toàn vi điều khiển 3.3V (ESP32, Pi) với module 5V.', ['Nối ESP32 với LED WS2812 5V', 'Nối Raspberry Pi với Arduino', 'Nối cảm biến 5V với Pico']],
  [/i2c (bus )?extender|p82b715|i2c hub|qwiic hub|qw\/st/, 'comm', 'Mạch mở rộng/kéo dài bus I2C.', 'Nối nhiều cảm biến I2C hoặc kéo dây I2C xa hơn.', ['Trạm cảm biến nhiều module', 'Đặt cảm biến cách bo vài mét', 'Mở rộng hệ Qwiic/STEMMA']],
  [/isolat.*(rs485|interface)|digital isolator|rs485 isolation/, 'comm', 'Mạch cách ly tín hiệu giao tiếp, chống nhiễu và chống cháy lan.', 'Bảo vệ vi điều khiển khi nối với máy công nghiệp, dây dài ngoài trời.', ['Nối ESP32 với biến tần an toàn', 'Mạng RS485 ngoài trời', 'Đọc thiết bị khác nguồn đất']],
  [/obd|elm327|stn11|k-line|iso9141|lin bus/, 'car', 'Mạch đọc cổng chẩn đoán OBD2 của ô tô (qua Bluetooth/Wi-Fi/USB).', 'Đọc lỗi xe, xem tốc độ, vòng tua, nhiệt độ nước, mức hao xăng.', ['Màn hình đồng hồ phụ cho ô tô', 'Đọc và xóa lỗi đèn check engine', 'Ghi hành trình và mức tiêu hao nhiên liệu']],
  [/ethercat/, 'plc', 'Bo EtherCAT: mạng công nghiệp tốc độ cao điều khiển servo và I/O đồng bộ.', 'Điều khiển nhiều trục servo chính xác cho máy CNC, robot.', ['Máy CNC nhiều trục dùng servo', 'Robot công nghiệp mini', 'Dây chuyền lắp ráp tự động']],
  [/modbus/, 'plc', 'Module I/O Modbus: đọc vào/xuất ra tín hiệu số hoặc tương tự qua mạng RS485/TCP.', 'Mở rộng ngõ vào ra cho PLC, máy tính, ESP32 trong tủ điện.', ['Tủ điều khiển bơm và quạt nhà xưởng', 'Thu tín hiệu cảm biến 4-20mA', 'Điều khiển relay từ xa qua mạng']],

  /* ---------- Hiển thị ---------- */
  [/e-?paper|e-?ink|epd|ssd1680|uc8151|il0373/, 'disp', 'Màn hình giấy điện tử (e-paper): giữ hình khi mất điện, đọc rõ dưới nắng, rất tiết kiệm pin.', 'Hiển thị thông tin ít thay đổi: lịch, thời tiết, nhãn giá, bảng tên.', ['Lịch, thời tiết treo tường chạy pin nhiều tháng', 'Nhãn giá điện tử', 'Bảng tên phòng họp']],
  [/oled|ssd13|sh110|ssd1327/, 'disp', 'Màn hình OLED nhỏ, tương phản cao, nét, giao tiếp I2C/SPI.', 'Hiển thị số đo, menu, trạng thái cho thiết bị nhỏ.', ['Đồng hồ nhiệt độ độ ẩm mini', 'Máy đo pin có màn hình', 'Menu cài đặt cho máy tự làm']],
  [/round (tft|lcd)|gc9a01|round display|1\.28/, 'disp', 'Màn hình tròn màu, đẹp cho mặt đồng hồ.', 'Làm đồng hồ, đồng hồ đo, mắt robot.', ['Đồng hồ đeo tay tự làm', 'Đồng hồ tốc độ, vòng tua cho xe', 'Mắt robot biểu cảm']],
  [/tft|ili9|st77|ips|lcd touch|touch display|display dev board|lcd display/, 'disp', 'Màn hình LCD màu (TFT/IPS), một số loại có cảm ứng.', 'Giao diện màu cho thiết bị: đồ thị, hình ảnh, nút bấm cảm ứng.', ['Bảng điều khiển nhà thông minh', 'Máy hiện sóng mini', 'Khung ảnh điện tử']],
  [/lcd ?1602|lcd ?2004|12864|st7920|character lcd/, 'disp', 'Màn hình LCD ký tự (2-4 dòng) hoặc đồ họa đơn sắc, rẻ, dễ dùng.', 'Hiển thị số đo, thông báo, menu đơn giản.', ['Máy đo nhiệt độ hiển thị LCD', 'Đồng hồ hẹn giờ', 'Máy in 3D/máy CNC hiển thị trạng thái']],
  [/nextion|dgus|\bhmi\b/, 'disp', 'Màn hình HMI cảm ứng tự xử lý giao diện; vi điều khiển chỉ cần gửi/nhận lệnh qua UART.', 'Làm giao diện cảm ứng đẹp cho máy móc mà không cần vi điều khiển mạnh.', ['Bảng điều khiển máy ép, máy đóng gói', 'Màn hình điều khiển lò sấy', 'Giao diện điều khiển máy pha chế']],
  [/max7219|ht16k33|led matrix|hub75|ws2812 8x8|matrix display|smart matrix/, 'disp', 'Ma trận LED: bảng chữ/hình bằng nhiều điểm LED.', 'Bảng chữ chạy, đồng hồ, hiển thị hình đơn giản, bảng quảng cáo nhỏ.', ['Bảng chữ chạy cửa hàng', 'Đồng hồ ma trận LED', 'Bảng tỉ số thể thao']],
  [/tm1637|7 segment|7-segment|seven segment|four digit/, 'disp', 'Màn hình LED 7 đoạn hiển thị số.', 'Hiển thị số rõ, sáng: giờ, nhiệt độ, đếm.', ['Đồng hồ LED', 'Bộ đếm sản phẩm', 'Hẹn giờ nấu ăn']],
  [/vfd (clock|display|\d)/, 'disp', 'Màn hình huỳnh quang chân không (VFD), sáng xanh đặc trưng.', 'Hiển thị chữ số kiểu cổ điển rất đẹp.', ['Đồng hồ VFD trang trí', 'Hiển thị cho ampli', 'Bảng tin bàn làm việc']],
  [/hdmi|mipi|lvds|dsi|dvi|display controller|screen hub/, 'disp', 'Bo chuyển đổi/điều khiển màn hình (HDMI, MIPI, LVDS).', 'Dùng lại màn hình laptop, tablet cũ; nối màn hình với máy tính nhúng.', ['Biến màn hình laptop cũ thành màn hình rời', 'Màn hình phụ cho Raspberry Pi', 'Màn hình xem camera']],

  /* ---------- Nguồn DC-DC ---------- */
  [/buck.?boost|ltc3780|tps63|bidirectional|positive negative|sepic/, 'dcdc', 'Mạch nguồn tăng-hạ áp: giữ điện áp ra ổn định dù điện vào cao hơn hay thấp hơn.', 'Lấy điện áp cố định từ pin có điện áp thay đổi, nguồn năng lượng mặt trời, ắc quy.', ['Nguồn 12V ổn định từ pin 3S-4S', 'Sạc laptop bằng ắc quy xe', 'Nguồn cho modem chạy pin khi mất điện']],
  [/lm2596|xl401|mp1584|mp2307|tps54|buck|step.?down|ha ap/, 'dcdc', 'Mạch hạ áp DC-DC (buck): giảm điện áp cao xuống thấp với hiệu suất cao, ít nóng.', 'Lấy 5V/3.3V/12V từ ắc quy, pin, nguồn adapter cao hơn.', ['Sạc điện thoại bằng ắc quy 12V', 'Nguồn cho ESP32 từ pin 24V', 'Nguồn bàn điều chỉnh được']],
  [/mt3608|xl6009|xl6019|lm2577|tps61|boost|step.?up|tang ap/, 'dcdc', 'Mạch tăng áp DC-DC (boost): nâng điện áp thấp lên cao.', 'Lấy 5V, 12V, 24V từ pin 3.7V hoặc nguồn thấp hơn.', ['Sạc dự phòng tự làm từ pin 18650', 'Chạy quạt 12V bằng pin 3.7V', 'Nguồn cho LED dây từ pin']],
  [/ams1117|\b78(m|l)?\d\d\b|lm317|lm338|lm350|lt3042|tps7a|ldo|voltage regulator|regulator/, 'dcdc', 'IC/mạch ổn áp tuyến tính: cho điện áp ra ổn định, ít nhiễu (nhưng tỏa nhiệt khi chênh áp lớn).', 'Cấp nguồn sạch cho vi điều khiển, cảm biến, mạch âm thanh.', ['Nguồn 3.3V cho ESP32', 'Nguồn ít nhiễu cho DAC âm thanh', 'Nguồn điều chỉnh LM317 cho phòng thí nghiệm']],
  [/isolated (dc|\d)|isolated dc.?dc|b0505|1w isolated|3w isolated|5w isolated/, 'dcdc', 'Module DC-DC cách ly: đầu ra không nối điện với đầu vào, chống nhiễu và an toàn.', 'Cấp nguồn riêng cho mạch giao tiếp, đo lường, tránh vòng đất.', ['Nguồn cách ly cho RS485', 'Nguồn cho mạch đo điện áp cao', 'Chống ù cho mạch âm thanh']],

  /* ---------- AC-DC ---------- */
  [/hlk-pm|irm-|rac\d|nfm-|encapsulated|ac.?dc|lrs-|\d+v din rail|transformerless|220v.*(dc|12v|5v)|85-265|meanwell|switching power/, 'acdc', 'Nguồn chuyển điện lưới 220V AC sang điện một chiều (5V, 12V, 24V…).', 'Cấp nguồn cho mạch điện tử, LED, động cơ từ ổ điện nhà.', ['Công tắc Wi-Fi gắn trong hộp âm tường', 'Nguồn cho tủ điều khiển 24V', 'Nguồn cho dây LED, camera']],
  [/\bups\b/, 'pwr', 'Module UPS mini: giữ điện cho thiết bị khi mất điện bằng pin dự phòng.', 'Giữ modem, camera, Raspberry Pi chạy khi cúp điện.', ['UPS cho modem Wi-Fi', 'Nguồn dự phòng camera an ninh', 'Giữ máy in 3D khi mất điện']],

  /* ---------- Pin, sạc ---------- */
  [/balanc/, 'bms', 'Mạch cân bằng cell pin: làm điện áp các cell trong khối pin bằng nhau.', 'Giữ khối pin lithium bền, đủ dung lượng, tránh cell yếu chết sớm.', ['Khối pin xe điện tự đóng', 'Pin lưu trữ điện mặt trời LiFePO4', 'Phục hồi khối pin bị lệch cell']],
  [/\bbms\b|battery .*protection|\b\d{1,2}s (lifepo4 )?\d|daly|\bjbd\b|\bjk\b/, 'bms', 'Mạch bảo vệ pin (BMS): chống sạc quá, xả quá, quá dòng, chập mạch cho khối pin lithium.', 'Bắt buộc khi tự đóng khối pin lithium nhiều cell.', ['Đóng pin cho xe đạp điện', 'Pin máy khoan, máy cắt cỏ tự làm', 'Bộ lưu điện mặt trời']],
  [/tp4056|tc4056|mcp73831|lithium charge|1s .*charger|18650.*charger|21700 charger|lifepo4 .*charger/, 'chg', 'Mạch sạc pin lithium 1 cell (3.7V) qua cổng USB.', 'Sạc pin 18650/LiPo cho thiết bị nhỏ tự làm.', ['Đèn pin sạc USB', 'Sạc dự phòng tự làm', 'Cảm biến không dây chạy pin sạc']],
  [/balance charger|[2-6]s lithium|nguon sac pin|sac pin li/, 'chg', 'Mạch sạc cân bằng cho pin lithium nhiều cell.', 'Sạc khối pin 2S-6S an toàn, đều các cell.', ['Sạc pin máy khoan tự đóng', 'Sạc pin xe RC', 'Sạc pin loa kéo']],
  [/ip23|ip53|ip5306|ip5328|powerbank|power bank/, 'chg', 'Mạch sạc dự phòng: sạc pin và xuất ra USB (có loại sạc nhanh).', 'Tự làm sạc dự phòng, nguồn USB chạy pin.', ['Sạc dự phòng từ pin 18650 cũ', 'Nguồn USB cho camera, quạt mini', 'Đèn cắm trại sạc được']],
  [/usb.?c pd|pd trigger|ip2721|qc3|qc4|sw35|usb pd|type-c pd|pd charger|pd board/, 'chg', 'Mạch USB-C Power Delivery: lấy điện áp cao (9-20V) từ củ sạc USB-C, hoặc làm bộ sạc nhanh.', 'Dùng củ sạc điện thoại/laptop làm nguồn cho mỏ hàn, LED, động cơ; tự làm bộ sạc nhanh.', ['Mỏ hàn chạy bằng củ sạc laptop', 'Nguồn 12V từ cổng USB-C', 'Ổ sạc nhanh nhiều cổng gắn bàn']],
  [/bq24|bq25|power path|usb charger/, 'chg', 'IC/mạch quản lý sạc pin có đường nguồn thông minh (vừa sạc vừa dùng).', 'Thiết bị chạy pin cắm sạc vẫn dùng được, sạc nhanh an toàn.', ['Thiết bị cầm tay sạc USB', 'Sạc pin bằng tấm pin mặt trời nhỏ', 'Nguồn dự phòng cho Raspberry Pi']],
  [/supercap/, 'chg', 'Mạch sạc tụ siêu điện dung.', 'Lưu điện ngắn hạn, sạc/xả rất nhanh, bền hàng trăm nghìn lần.', ['Giữ điện cho thiết bị khi mất nguồn vài giây', 'Đèn năng lượng mặt trời dùng siêu tụ', 'Kích đề xe']],
  [/\bqi\b|wireless charg/, 'chg', 'Mạch sạc không dây chuẩn Qi (phát hoặc nhận).', 'Sạc không dây điện thoại, thiết bị kín nước.', ['Bàn làm việc gắn sạc không dây', 'Đèn ngủ sạc không dây', 'Thiết bị chống nước sạc không cần cổng']],
  [/spot weld/, 'sol', 'Máy/mạch hàn điểm: hàn lá niken vào cell pin bằng xung dòng lớn.', 'Đóng khối pin 18650/21700 không cần hàn thiếc (không làm nóng pin).', ['Đóng pin xe đạp điện', 'Pin máy khoan, máy hút bụi', 'Pin lưu điện']],
  [/capacity tester|internal resistance|battery tester|lithium capacity/, 'meas', 'Mạch đo dung lượng hoặc điện trở trong của pin.', 'Kiểm tra pin cũ còn tốt không, chọn cell đều nhau khi đóng pin.', ['Lọc cell 18650 từ pin laptop cũ', 'Kiểm tra ắc quy xe', 'Chọn cell đóng khối pin']],
  [/jump starter/, 'pwr', 'Module kích bình ô tô: cấp dòng lớn để nổ máy khi ắc quy yếu.', 'Kích nổ xe khi ắc quy hết.', ['Bộ kích bình ô tô tự làm', 'Nguồn khẩn cấp cho xe', 'Sạc dự phòng kiêm kích bình']],
  [/dps\d|xy-sk|programmable supply|bench supply|zk-4kx|adjustable supply/, 'pwr', 'Module nguồn số điều chỉnh được điện áp và giới hạn dòng, có màn hình.', 'Làm nguồn bàn thí nghiệm, sạc pin có giới hạn dòng.', ['Nguồn bàn thí nghiệm từ adapter laptop', 'Sạc ắc quy có giới hạn dòng', 'Thử LED, động cơ an toàn']],
  [/electronic load|dc load/, 'meas', 'Tải điện tử: rút dòng điều chỉnh được để thử nguồn, pin.', 'Kiểm tra nguồn, sạc dự phòng có đủ công suất; đo dung lượng pin.', ['Thử sạc dự phòng có đúng dung lượng', 'Kiểm tra nguồn tự làm', 'Xả pin đo dung lượng']],
  [/atx/, 'pwr', 'Bo nguồn ATX mini cho máy tính nhỏ.', 'Cấp nguồn cho mini PC, máy chủ nhỏ từ nguồn 12V.', ['Máy chủ mini chạy 12V', 'PC trên ô tô', 'Máy tính chạy điện mặt trời']],

  /* ---------- Mặt trời ---------- */
  [/microinverter|(?<!(spindle|vfd) )inverter|pure sine/, 'pv', 'Bộ nghịch lưu: đổi điện một chiều từ pin mặt trời/ắc quy thành điện xoay chiều 220V.', 'Chạy đồ điện gia dụng từ ắc quy, điện mặt trời.', ['Điện mặt trời cho chòi rẫy', 'Lưu điện cho quạt, đèn khi cúp điện', 'Hòa lưới công suất nhỏ']],
  [/tracker/, 'pv', 'Bộ điều khiển xoay tấm pin mặt trời theo hướng nắng.', 'Tăng sản lượng điện mặt trời 20-30% so với tấm cố định.', ['Giàn pin xoay theo mặt trời', 'Mô hình học tập năng lượng', 'Máy sấy năng lượng mặt trời']],
  [/street light|garden led|solar garden/, 'pv', 'Mạch điều khiển đèn năng lượng mặt trời: sạc ban ngày, tự bật đèn ban đêm.', 'Làm đèn sân, đèn đường không cần kéo điện.', ['Đèn đường hẻm năng lượng mặt trời', 'Đèn sân vườn', 'Đèn chuồng trại']],
  [/water pump/, 'pv', 'Mạch chạy bơm nước trực tiếp từ pin mặt trời.', 'Bơm tưới không cần điện lưới.', ['Tưới rẫy bằng điện mặt trời', 'Bơm nước hồ cá', 'Bơm giếng cho chuồng trại']],
  [/mppt|solar|\bpv\b/, 'pv', 'Bộ điều khiển sạc năng lượng mặt trời: sạc ắc quy/pin từ tấm pin, loại MPPT lấy được nhiều điện hơn.', 'Lưu điện mặt trời vào ắc quy, pin lithium cho đèn, camera, máy bơm.', ['Hệ điện mặt trời cho camera ngoài vườn', 'Trạm sạc điện thoại năng lượng mặt trời', 'Điện cho trạm cảm biến xa nhà']],

  /* ---------- Động cơ ---------- */
  [/vesc|odrive|simplefoc|\bfoc\b|tmc4671|tmc6100|drv830|drv831|drv832|drv835|l6234|stspin32f|stspin32g4/, 'foc', 'Mạch điều khiển động cơ không chổi than (BLDC) bằng thuật toán FOC: êm, mượt, điều khiển được lực và vị trí.', 'Điều khiển động cơ BLDC cho xe điện, robot, gimbal, khớp robot.', ['Ván trượt điện tự làm', 'Khớp robot chạy động cơ BLDC', 'Gimbal chống rung camera']],
  [/\besc\b|bldc|brushless/, 'foc', 'Mạch điều tốc động cơ không chổi than (ESC/BLDC driver).', 'Điều khiển tốc độ động cơ BLDC cho xe điện, quạt, drone, máy công cụ.', ['Xe đạp điện tự chế', 'Drone, máy bay RC', 'Quạt hút công suất lớn chỉnh tốc']],
  [/closed loop|cl57|cl86|servo42|servo57/, 'step', 'Driver động cơ bước vòng kín: có encoder nên không mất bước, chạy khỏe và mát hơn.', 'Máy CNC, máy in 3D, máy tự động cần chính xác cao.', ['Máy CNC phay gỗ không lệch bước', 'Bàn trượt máy cắt laser', 'Máy dán nhãn tự động']],
  [/a4988|drv8825|tmc2|tmc5|tb6600|dm5\d\d|dm8\d\d|dm4\d\d|lv8729|tb67|l64[78]0|stspin|easydriver|a3967|stepper|dong co buoc/, 'step', 'Driver động cơ bước: biến xung từ vi điều khiển thành bước quay chính xác của động cơ bước.', 'Điều khiển động cơ bước trong máy in 3D, CNC, máy cắt, máy tự động.', ['Máy in 3D, máy CNC mini', 'Bàn trượt quay phim time-lapse', 'Máy cuộn dây, máy cấp phôi']],
  [/uln2003|28byj/, 'step', 'Driver cho động cơ bước nhỏ 28BYJ-48 (5V).', 'Chuyển động chậm, chính xác cho mô hình, rèm, khóa.', ['Rèm cửa tự động', 'Máy cho cá ăn hẹn giờ', 'Đồng hồ cơ chạy động cơ bước']],
  [/pca9685|servo driver|servo controller|servo board|servo expansion|\d+ channel servo/, 'robot', 'Mạch điều khiển nhiều servo cùng lúc (16-32 kênh) qua I2C hoặc UART.', 'Điều khiển cánh tay robot, robot nhện, mô hình nhiều khớp.', ['Robot nhện 4-6 chân', 'Cánh tay robot 6 bậc', 'Mô hình chuyển động nhiều servo']],
  [/l298|tb6612|drv88|bts7960|ibt-2|vnh|l9110|mx1508|h.?bridge|motor driver|motoron|motor control board|dual motor|dc motor/, 'mot', 'Mạch điều khiển động cơ DC (cầu H): chạy tiến, lùi, chỉnh tốc độ bằng PWM.', 'Điều khiển động cơ bánh xe robot, cửa cuốn, máy bơm, tời.', ['Xe robot 2-4 bánh', 'Cửa cổng trượt tự động', 'Tời kéo, xe chở hàng mini']],
  [/pwm .*speed|speed regulator|speed controller|soft start|brake/, 'mot', 'Mạch chỉnh tốc độ (và khởi động êm, phanh) cho động cơ DC bằng PWM.', 'Chỉnh tốc độ quạt, máy bơm, máy khoan, băng tải.', ['Máy khoan mạch chỉnh tốc', 'Quạt 12V chỉnh tốc', 'Băng tải tốc độ thay đổi được']],
  [/\bscr\b|ac motor|\bac .*speed/, 'mot', 'Mạch điều khiển động cơ/thiết bị xoay chiều 220V bằng triac/SCR.', 'Chỉnh tốc độ máy mài, máy khoan, quạt 220V; khởi động êm.', ['Chỉnh tốc máy mài, máy khoan bàn', 'Dimmer đèn sợi đốt', 'Chỉnh nhiệt máy hàn nhựa']],
  [/vfd|spindle inverter|bien tan|inverter.*spindle|spindle vfd/, 'cnc', 'Biến tần: điều khiển tốc độ động cơ xoay chiều/spindle bằng cách đổi tần số.', 'Chạy và chỉnh tốc spindle máy CNC, động cơ 3 pha từ điện 1 pha.', ['Spindle máy CNC phay', 'Máy tiện mini chỉnh tốc', 'Quạt hút công nghiệp chỉnh tốc']],
  [/linear actuator|xi lanh dien/, 'mech', 'Xi lanh điện (bộ truyền động tuyến tính): đẩy kéo thẳng bằng động cơ.', 'Mở cửa, nâng hạ, đẩy vật mà không cần khí nén.', ['Cửa chuồng gà tự đóng mở', 'Bàn nâng hạ', 'Cửa sổ nhà kính tự mở']],
  [/peristaltic|dosing pump|pump motor|pump controller(?!.*desolder)/, 'mot', 'Bơm nhu động/bơm định lượng điều khiển bằng động cơ.', 'Bơm chính xác lượng chất lỏng: dung dịch, phân bón, hóa chất.', ['Máy pha dung dịch thủy canh', 'Máy pha cocktail tự động', 'Châm phân tự động']],
  [/vibration motor|rung/, 'mot', 'Mạch điều khiển động cơ rung.', 'Tạo rung báo hiệu, rung cấp liệu.', ['Đồng hồ báo thức rung', 'Găng tay báo hiệu cho người khiếm thị', 'Máy rung sàng cát']],
  [/servo|actuator/, 'robot', 'Động cơ servo/cơ cấu chấp hành: quay tới góc mong muốn theo lệnh.', 'Điều khiển góc chính xác cho robot, mô hình, khóa.', ['Cánh tay robot', 'Khóa cửa điều khiển', 'Mô hình xe RC']],
  [/solenoid/, 'fn', 'Mạch điều khiển nam châm điện (solenoid) hoặc van điện từ.', 'Đóng mở van nước, chốt khóa, đẩy vật.', ['Khóa cửa điện từ', 'Van tưới tự động', 'Máy gõ chuông']],
  [/mosfet (driver|switch)|mosfet trigger|high power mosfet/, 'fn', 'Mạch công tắc MOSFET: dùng tín hiệu nhỏ từ vi điều khiển để đóng ngắt tải DC dòng lớn.', 'Bật tắt hoặc PWM đèn LED, động cơ, bơm, gia nhiệt DC.', ['Chỉnh sáng dây LED 12V', 'Bật tắt máy bơm DC', 'Điều khiển bàn gia nhiệt']],

  /* ---------- CNC / in 3D ---------- */
  [/grbl|fluidnc|dlc32|cnc shield|g-code/, 'cnc', 'Bo điều khiển máy CNC/khắc laser chạy GRBL/FluidNC: đọc G-code và phát xung cho động cơ bước.', 'Điều khiển máy CNC mini, máy khắc laser, máy vẽ.', ['Máy khắc laser gỗ, da', 'Máy CNC phay mạch in', 'Máy vẽ, máy cắt decal']],
  [/mach3|mach4|nvem|ddcs|planetcnc|mesa|linuxcnc|motion control|motion controller/, 'cnc', 'Bộ điều khiển chuyển động cho máy CNC (Mach3/Mach4/LinuxCNC/DDCS): điều khiển nhiều trục chính xác.', 'Điều khiển máy CNC phay, tiện, cắt plasma cỡ lớn.', ['Máy CNC phay gỗ cỡ lớn', 'Máy cắt plasma tôn', 'Máy tiện CNC mini']],
  [/probe|tool length|touch plate/, 'cnc', 'Đầu dò/tấm dò cho máy CNC: tự đo chiều dài dao và mặt phôi.', 'Đặt gốc tọa độ nhanh và chính xác khi thay dao.', ['Máy CNC tự dò gốc Z', 'Đo phôi trước khi phay', 'Quét bề mặt phôi cong']],
  [/tool changer/, 'cnc', 'Bộ điều khiển thay dao tự động cho máy CNC.', 'Gia công nhiều dao không cần dừng máy.', ['Máy CNC thay dao tự động', 'Dây chuyền phay nhiều bước', 'Máy khoan nhiều mũi']],
  [/mpg|handwheel/, 'cnc', 'Tay quay MPG: điều khiển di chuyển trục máy CNC bằng tay.', 'Chỉnh vị trí dao, phôi chính xác khi gá máy.', ['Gá phôi máy CNC', 'Điều khiển máy tiện bằng tay quay', 'Chỉnh máy khắc laser']],
  [/limit switch|optical limit|endstop/, 'cnc', 'Công tắc hành trình: báo khi trục máy chạy tới giới hạn.', 'Về gốc máy, chống chạy quá hành trình.', ['Máy in 3D, CNC về gốc', 'Cửa cuốn tự dừng', 'Băng tải dừng cuối hành trình']],
  [/laser engraver|laser controller|laser attachment|laser module/, 'cnc', 'Bo điều khiển/đầu khắc laser.', 'Khắc chữ, hình lên gỗ, da, mica; cắt vật liệu mỏng.', ['Khắc logo lên quà tặng gỗ', 'Cắt mô hình bìa, gỗ mỏng', 'Khắc tem nhãn da']],
  [/plasma/, 'cnc', 'Bo điều khiển máy cắt plasma CNC (điều khiển độ cao đầu cắt).', 'Cắt tôn, thép tấm theo bản vẽ.', ['Cắt chữ, hoa văn sắt trang trí', 'Cắt bích, pát sắt', 'Cắt tôn làm vỏ máy']],
  [/3018|router kit|cnc kit/, 'cnc', 'Bộ máy CNC mini lắp ráp.', 'Phay gỗ, nhựa, mạch in; khắc laser khi gắn đầu laser.', ['Phay mạch in tại nhà', 'Khắc bảng tên gỗ', 'Làm khuôn nhỏ']],
  [/skr|octopus|manta|monster8|robin nano|duet|3d printer board|printer controller/, 'p3d', 'Bo mạch chủ máy in 3D: điều khiển động cơ, đầu nóng, bàn nhiệt, chạy Marlin/Klipper.', 'Nâng cấp, sửa hoặc tự chế máy in 3D.', ['Nâng cấp máy in 3D chạy êm, nhanh với Klipper', 'Tự chế máy in 3D khổ lớn', 'Máy in 3D nhiều đầu']],
  [/ebb\d|sb2209|toolhead|u2c|klipper/, 'p3d', 'Bo đầu in CAN cho Klipper: gom dây đầu in vào một cáp CAN.', 'Giảm dây nối máy in 3D, đầu in gọn và tin cậy hơn.', ['Máy in Voron/CoreXY gọn dây', 'Nâng cấp đầu in thay nhanh', 'Máy in nhiều đầu dùng CAN']],
  [/bltouch|cr touch|klicky|inductive|lj12a3|leveling|z probe/, 'p3d', 'Cảm biến cân bàn tự động cho máy in 3D.', 'Đo độ cong bàn in để lớp đầu bám đều.', ['Nâng cấp máy in 3D cân bàn tự động', 'Máy in khổ lớn bàn không phẳng', 'Đầu dò cho máy CNC mini']],
  [/runout|clog|filament motion|filament sensor/, 'p3d', 'Cảm biến sợi nhựa: báo hết sợi hoặc kẹt sợi.', 'Tự dừng in khi hết hoặc tắc nhựa, tránh hỏng bản in.', ['Máy in 3D tự dừng khi hết nhựa', 'Báo kẹt nhựa qua điện thoại', 'In dài giờ không cần canh']],
  [/input shaping|resonance|adxl345/, 'p3d', 'Cảm biến gia tốc dùng đo rung để cài input shaping cho Klipper.', 'Giảm rung, cho phép in nhanh hơn mà vẫn đẹp.', ['Tăng tốc máy in 3D', 'Hiệu chỉnh rung máy CNC', 'Đo rung máy móc']],
  [/extruder|hotend|nozzle|heater mosfet/, 'p3d', 'Linh kiện đầu in máy in 3D (đùn nhựa, đầu nóng, béc).', 'Đùn và nung chảy nhựa; nâng cấp in nhanh hơn, in nhựa kỹ thuật.', ['Nâng cấp in nhựa dẻo TPU', 'In nhanh với đầu lưu lượng cao', 'Sửa máy in tắc béc']],
  [/filament dryer|dryer/, 'p3d', 'Bộ sấy sợi nhựa in 3D có điều khiển nhiệt.', 'Sấy nhựa bị ẩm để bản in không rỗ, không giòn.', ['Hộp sấy nhựa tự làm', 'Tủ chứa nhựa chống ẩm', 'Sấy nhựa Nylon, PETG']],
  [/enclosure|air filter|chamber/, 'p3d', 'Phụ kiện buồng máy in 3D: vỏ kín, lọc khí, giữ nhiệt buồng.', 'In nhựa ABS/ASA không cong vênh, lọc mùi khói nhựa.', ['Buồng in kín có quạt lọc than hoạt tính', 'Giữ nhiệt in ABS', 'Giảm ồn máy in']],
  [/filament maker|filament puller|pet bottle/, 'p3d', 'Máy/cơ cấu tự làm sợi nhựa in 3D (từ chai nhựa PET hoặc hạt nhựa).', 'Tái chế chai nhựa thành sợi in 3D.', ['Máy kéo sợi từ chai PET', 'Tái chế bản in hỏng', 'Làm sợi nhựa màu riêng']],
  [/resin/, 'p3d', 'Bo điều khiển máy in 3D resin (in bằng ánh sáng UV).', 'Sửa, tự làm máy in resin chi tiết cao.', ['In tượng, mô hình chi tiết', 'In khuôn trang sức', 'In răng giả mẫu']],
  [/multicolor|filament changer/, 'p3d', 'Bộ đổi sợi nhiều màu cho máy in 3D.', 'In nhiều màu, nhiều loại nhựa trên một bản in.', ['In logo nhiều màu', 'In đồ chơi nhiều màu', 'In có lớp chống đỡ tan được']],
  [/3d pen/, 'kit', 'Bộ bút in 3D/robot vẽ cho người mới.', 'Học sáng tạo, vẽ hình 3D bằng nhựa.', ['Đồ chơi STEM cho trẻ', 'Sửa nhỏ đồ nhựa', 'Vẽ mô hình 3D']],

  /* ---------- Nhiệt ---------- */
  [/peltier|tec1|thermoelectric/, 'heat', 'Sò nóng lạnh (Peltier) và mạch điều khiển: một mặt lạnh, một mặt nóng khi cấp điện.', 'Làm lạnh hoặc làm nóng nhỏ không cần máy nén: tủ mini, làm mát chip.', ['Tủ lạnh mini đựng mỹ phẩm, sữa', 'Máy làm mát nước uống', 'Máy hút ẩm mini']],
  [/rex-c100|xmt7100|pid|stc-1000|w1209|xh-w30|thermostat|temperature control|nhiet do/, 'heat', 'Bộ điều khiển nhiệt độ: tự bật tắt thiết bị sưởi hoặc làm mát để giữ nhiệt độ cài đặt (loại PID giữ rất ổn định).', 'Giữ nhiệt độ cho lò sấy, máy ấp trứng, tủ ủ, bể nước.', ['Máy ấp trứng tự làm', 'Tủ sấy thực phẩm, nông sản', 'Lò ủ sữa chua, ủ bột']],
  [/stc-3028|humidity thermostat/, 'heat', 'Bộ điều khiển cả nhiệt độ và độ ẩm.', 'Giữ nhiệt ẩm cho nhà nấm, máy ấp, tủ bảo quản.', ['Máy ấp trứng tự đảo', 'Nhà trồng nấm', 'Tủ chống ẩm máy ảnh']],
  [/\bssr\b|solid state relay/, 'relay', 'Relay bán dẫn (SSR): đóng ngắt tải điện bằng tín hiệu nhỏ, không tiếng kêu, không mòn tiếp điểm.', 'Bật tắt thường xuyên tải nhiệt, đèn, động cơ nhỏ; dùng với bộ điều nhiệt PID.', ['Bộ điều khiển lò nướng PID', 'Bể gia nhiệt nước', 'Máy ép nhiệt']],
  [/thermal cutoff|thermal fuse|temperature fuse|bimetal|overtemp|thermal relay|thermal shutdown|nhiet relay/, 'heat', 'Công tắc/cầu chì nhiệt: tự ngắt khi quá nóng để chống cháy.', 'Bảo vệ máy sưởi, ấm đun, động cơ, khối pin khỏi quá nhiệt.', ['Thêm bảo vệ quá nhiệt cho máy sấy tự làm', 'Bảo vệ motor máy bơm', 'Chống cháy cho bàn gia nhiệt']],
  [/\bptc\b|silicone heat|cartridge heater|heater|heating|hot plate|gia nhiet/, 'heat', 'Bộ phận gia nhiệt (PTC, miếng silicon, thanh nhiệt) và mạch điều khiển.', 'Sưởi, sấy, giữ ấm, làm nóng bàn in, lò nhỏ.', ['Máy sấy nông sản mini', 'Bàn nhiệt máy in 3D', 'Hộp ủ ấm cho thú cưng']],
  [/\bfan\b|\bquat\b/, 'heat', 'Mạch điều khiển quạt theo nhiệt độ.', 'Tự bật và chỉnh tốc quạt tản nhiệt khi nóng.', ['Quạt tản nhiệt tủ mạng', 'Làm mát ampli', 'Thông gió tủ điện']],
  [/reflow/, 'sol', 'Bộ điều khiển lò hàn reflow: chạy đúng biểu đồ nhiệt để hàn linh kiện dán.', 'Hàn mạch SMD hàng loạt tại nhà bằng lò nướng chế lại.', ['Lò hàn reflow từ lò nướng cũ', 'Hàn mạch SMD tự thiết kế', 'Sửa mạch BGA']],

  /* ---------- Hàn & sửa chữa ---------- */
  [/t12|t210|t245|c245|f245|ts100|ts1c|pinecil|jbc|tram han|solder(ing)? (iron|station)|solder controller|solder iron/, 'sol', 'Mỏ hàn/trạm hàn điều khiển nhiệt độ, nóng nhanh, giữ nhiệt ổn định.', 'Hàn linh kiện xuyên lỗ và dán, sửa mạch điện tử.', ['Trạm hàn T12 tự lắp', 'Mỏ hàn chạy pin, chạy USB-C mang đi', 'Bộ sửa chữa điện tử cơ động']],
  [/hot air|rework|bga/, 'sol', 'Máy khò nhiệt/thiết bị rework: thổi khí nóng tháo, hàn linh kiện dán.', 'Tháo IC, thay chip, sửa main điện thoại, laptop.', ['Thay IC sạc điện thoại', 'Tháo linh kiện từ mạch cũ để tái sử dụng', 'Hàn lại chip bị bong']],
  [/hot ?plate|preheat/, 'sol', 'Bàn nhiệt hàn SMD / bàn sấy mạch.', 'Hàn mạch linh kiện dán, làm nóng mạch trước khi khò.', ['Hàn mạch LED nhôm', 'Hàn mạch SMD nhỏ', 'Tháo LED khỏi bo nhôm']],
  [/fume|smoke extractor/, 'sol', 'Máy hút khói hàn.', 'Hút khói nhựa thông khi hàn, bảo vệ đường thở.', ['Góc hàn tại nhà an toàn', 'Bàn sửa chữa lớp học', 'Bàn làm việc xưởng điện tử']],
  [/desolder|thiec/, 'sol', 'Bơm hút thiếc điện.', 'Hút sạch thiếc để tháo linh kiện xuyên lỗ.', ['Tháo linh kiện từ mạch cũ', 'Sửa nguồn, ampli', 'Thay tụ phồng']],
  [/solder feeder|solder wire feeder|paste dispenser|flux/, 'sol', 'Dụng cụ cấp thiếc, nhựa thông, kem hàn tự động.', 'Hàn nhanh, đều tay khi làm nhiều mạch.', ['Bàn hàn bán tự động', 'Tra kem hàn mạch SMD', 'Hàn dây hàng loạt']],
  [/stencil|jig|holder|bed of nails|fixture/, 'sol', 'Gá, khuôn hỗ trợ hàn và kiểm tra mạch.', 'Giữ mạch chắc khi hàn, in kem hàn, kiểm tra mạch hàng loạt.', ['Gá in kem hàn cho mạch SMD', 'Kim test mạch sản xuất nhỏ', 'Kẹp giữ mạch khi sửa']],
  [/ultrasonic clean/, 'sol', 'Bể rửa siêu âm.', 'Làm sạch mạch điện tử, đầu phun, trang sức bằng sóng siêu âm.', ['Rửa mạch bị nước vào', 'Làm sạch béc in 3D', 'Rửa kính, trang sức']],
  [/microscope/, 'sol', 'Kính hiển vi điện tử xuất HDMI/USB.', 'Phóng to mạch để hàn và kiểm tra linh kiện nhỏ.', ['Bàn sửa điện thoại', 'Soi mối hàn SMD', 'Quan sát côn trùng, mẫu vật']],
  [/usb.*tester|pd tester|fnb58|um25|usb power meter|usb-c power meter/, 'meas', 'Đồng hồ đo USB: đo điện áp, dòng, công suất, giao thức sạc nhanh.', 'Kiểm tra củ sạc, cáp, sạc dự phòng có đúng công suất.', ['Kiểm tra cáp sạc tốt hay xấu', 'Đo dung lượng sạc dự phòng', 'Thử chế độ sạc nhanh']],

  /* ---------- Bảo vệ ---------- */
  [/efuse|overcurrent|over-current|current alarm|overload/, 'prot', 'Mạch bảo vệ quá dòng: tự ngắt khi dòng vượt mức.', 'Bảo vệ mạch, pin, động cơ khỏi chập và quá tải.', ['Bảo vệ đầu ra nguồn tự làm', 'Ngắt motor khi kẹt', 'Bảo vệ cổng USB']],
  [/reverse polarity|ideal diode|oring/, 'prot', 'Mạch chống cắm ngược cực / diode lý tưởng (sụt áp rất thấp).', 'Bảo vệ mạch khi lỡ đấu ngược nguồn, ghép hai nguồn dự phòng.', ['Chống đấu ngược ắc quy', 'Ghép nguồn adapter và pin dự phòng', 'Bảo vệ bo mạch ô tô']],
  [/surge|tvs|esd/, 'prot', 'Mạch chống sét lan truyền, xung áp, tĩnh điện.', 'Bảo vệ cổng giao tiếp và nguồn khỏi xung điện.', ['Bảo vệ dây RS485 ngoài trời', 'Chống xung cho thiết bị trên ô tô', 'Bảo vệ cổng USB']],
  [/inrush/, 'prot', 'Mạch hạn dòng khởi động.', 'Giảm dòng tăng vọt khi bật nguồn, tránh nhảy CB, cháy cầu chì.', ['Bật ampli công suất lớn êm', 'Khởi động nguồn tụ lớn', 'Bảo vệ công tắc']],
  [/over.?under voltage|overvoltage|undervoltage|voltage relay|voltage protect|low voltage cutoff|over-discharge|voltage monitor/, 'prot', 'Mạch bảo vệ điện áp: ngắt khi điện áp quá cao hoặc quá thấp.', 'Bảo vệ thiết bị khi điện lưới chập chờn, bảo vệ ắc quy khỏi xả cạn.', ['Bảo vệ tủ lạnh, máy bơm khi điện yếu', 'Ngắt tải khi ắc quy yếu', 'Bảo vệ hệ điện mặt trời']],
  [/phase|three phase/, 'prot', 'Rơ-le bảo vệ pha: phát hiện mất pha, đảo pha, lệch pha điện 3 pha.', 'Bảo vệ động cơ 3 pha khỏi cháy khi mất pha.', ['Tủ điện máy bơm 3 pha', 'Máy nén khí xưởng', 'Băng tải nhà máy']],
  [/leakage|ground fault|chong giat/, 'prot', 'Mạch giám sát dòng rò, chống giật.', 'Phát hiện rò điện để cảnh báo hoặc ngắt nguồn.', ['Cảnh báo rò điện máy nước nóng', 'Bảo vệ ổ cắm ngoài trời', 'Giám sát dòng rò tủ điện']],
  [/water leak/, 'prot', 'Mạch báo rò nước và ngắt van/điện.', 'Phát hiện nước tràn, tự đóng van.', ['Chống ngập máy giặt', 'Báo rò ống nước dưới bồn rửa', 'Bảo vệ phòng máy']],
  [/breaker|watchdog/, 'prot', 'Mạch tự reset/giám sát: tự khởi động lại thiết bị hoặc cầu dao khi bị treo, nhảy.', 'Giữ thiết bị chạy liên tục không cần người.', ['Tự reset modem bị treo', 'Tự đóng lại CB sau sự cố thoáng qua', 'Giám sát máy chủ mini']],

  /* ---------- LED ---------- */
  [/ws281|sk6812|apa102|addressable|neopixel|wled/, 'led', 'LED RGB định địa chỉ (WS2812/SK6812…): mỗi bóng đổi màu riêng, điều khiển bằng một dây tín hiệu.', 'Làm hiệu ứng đèn trang trí, đèn nhạc, màn hình LED.', ['Đèn hắt trần đổi màu theo nhạc', 'Đèn Noel hiệu ứng điều khiển bằng điện thoại', 'Đồng hồ vòng LED']],
  [/constant current|pt4115|lm3404|hv9910|al8805|xl6005|cob|led driver/, 'led', 'Mạch nguồn dòng không đổi cho LED công suất.', 'Cấp điện đúng dòng cho LED công suất để sáng ổn định, không cháy.', ['Đèn pha xe tự làm', 'Đèn trồng cây LED', 'Đèn rọi sân vườn']],
  [/dimmer|dali|dmx|pwm mosfet led/, 'led', 'Mạch chỉnh sáng LED (PWM, DALI, DMX).', 'Chỉnh độ sáng, hiệu ứng đèn trong nhà, sân khấu.', ['Đèn phòng khách chỉnh sáng', 'Đèn sân khấu DMX', 'Đèn ngủ dịu dần']],
  [/\brgb\b|music controller/, 'led', 'Bộ điều khiển dây LED RGB (Bluetooth, Zigbee, theo nhạc).', 'Điều khiển màu và hiệu ứng dây LED bằng điện thoại hoặc theo nhạc.', ['Đèn phòng game', 'Đèn quán cà phê đổi màu', 'Đèn hắt tủ kệ']],
  [/uv led|365nm|ir led|850nm|strobe|emergency/, 'led', 'Mạch điều khiển LED đặc biệt (UV, hồng ngoại, chớp, khẩn cấp).', 'Chiếu UV soi tiền/phơi mạch, đèn hồng ngoại cho camera, đèn chớp, đèn sự cố.', ['Hộp phơi UV làm mạch in', 'Đèn hồng ngoại cho camera đêm', 'Đèn sự cố khi cúp điện']],

  /* ---------- Âm thanh ---------- */
  [/tpa3|tda7498|pam84|pam86|class d|i2s amp|max98357/, 'aud', 'Mạch khuếch đại âm thanh class D: hiệu suất cao, ít nóng, nhỏ gọn.', 'Đánh loa cho loa Bluetooth, loa kéo, ampli tự làm.', ['Loa Bluetooth tự đóng', 'Loa kéo karaoke', 'Ampli cho loa vi tính']],
  [/lm1875|lm3886|tda20|lm386|amplifier|ampli/, 'aud', 'Mạch khuếch đại âm thanh.', 'Đánh loa từ nguồn nhạc điện thoại, máy tính.', ['Ampli nghe nhạc tự ráp', 'Loa trợ giảng', 'Loa cho radio tự làm']],
  [/pcm510|es90|cs4344|uda1334|xmos|\bdac\b|audio interface/, 'aud', 'Mạch giải mã âm thanh (DAC): đổi tín hiệu số thành âm thanh chất lượng cao.', 'Nghe nhạc chất lượng cao từ máy tính, Raspberry Pi, ESP32.', ['Máy nghe nhạc mạng bằng Raspberry Pi', 'DAC USB cho máy tính', 'Radio Internet ESP32']],
  [/ne5532|opa2134|max9814|preamp|pre-amp/, 'aud', 'Mạch tiền khuếch đại: tăng tín hiệu nhỏ (micro, đầu đĩa) trước khi vào ampli.', 'Khuếch đại micro, chỉnh âm sắc, làm bàn mixer nhỏ.', ['Mixer karaoke mini', 'Tiền khuếch đại micro thu âm', 'Mạch chỉnh bass treble']],
  [/inmp441|sph0645|i2s mic|microphone|\bmic\b/, 'aud', 'Micro số (I2S) hoặc micro có khuếch đại cho vi điều khiển.', 'Thu âm, đo tiếng ồn, nhận giọng nói, phát hiện âm thanh.', ['Máy đo độ ồn', 'Nhận lệnh giọng nói bằng ESP32', 'Đèn nháy theo nhạc']],
  [/qcc|csr86|bluetooth (5\.\d )?audio|bluetooth receiver|bluetooth audio/, 'aud', 'Mạch nhận âm thanh Bluetooth.', 'Biến loa, ampli cũ thành loa Bluetooth.', ['Nâng cấp dàn loa cũ nghe Bluetooth', 'Loa Bluetooth tự làm', 'Tai nghe/loa xe máy']],
  [/adau|dsp|crossover|subwoofer|lowpass/, 'aud', 'Mạch xử lý âm thanh số (DSP)/phân tần: chỉnh EQ, chia dải tần cho loa.', 'Tinh chỉnh âm thanh dàn loa, chia bass-treble, chống hú.', ['Dàn loa 2 đường tiếng có DSP', 'Loa sub tự làm', 'Xử lý âm thanh ô tô']],
  [/wm8960|codec|pt2314|selector|volume/, 'aud', 'Mạch codec/chọn nguồn/chỉnh âm lượng âm thanh.', 'Thu và phát âm thanh, chọn ngõ vào, chỉnh âm lượng điện tử.', ['Bộ chọn nguồn cho ampli', 'Máy ghi âm ESP32', 'Núm vặn âm lượng số']],
  [/speaker|\bloa\b/, 'aud', 'Loa nhỏ.', 'Phát âm thanh, giọng nói, tiếng báo cho thiết bị.', ['Chuông báo có giọng nói', 'Đồ chơi phát nhạc', 'Loa cho máy đọc sách']],

  /* ---------- PLC, relay ---------- */
  [/\bplc\b|fx1n|fx2n|dvp|cp1e|logo ?8|s7-12/, 'plc', 'Bộ điều khiển lập trình (PLC): đọc công tắc, cảm biến và điều khiển relay, van, động cơ theo chương trình, bền trong môi trường công nghiệp.', 'Tự động hóa máy móc, dây chuyền, bơm, quạt trong xưởng.', ['Tủ điều khiển trạm bơm', 'Máy đóng gói bán tự động', 'Điều khiển đèn, quạt nhà xưởng theo giờ']],
  [/industrial ethernet|ethernet switch/, 'plc', 'Bộ chia mạng công nghiệp gắn ray DIN.', 'Nối mạng nhiều thiết bị trong tủ điện.', ['Mạng tủ điều khiển', 'Nối camera và PLC', 'Mạng trạm bơm']],
  [/isolated .*input|digital i\/o|\b\d+ch (input|output|relay|di|do)\b|i\/o board|i\/o module/, 'plc', 'Module vào/ra công nghiệp có cách ly.', 'Nối cảm biến, công tắc 24V và tải với vi điều khiển an toàn.', ['Tủ điện điều khiển máy', 'Đọc cảm biến công nghiệp bằng ESP32', 'Điều khiển van khí nén']],
  [/timer|delay|xy-j02|xy-lj02|xy-wj01|xh-m194|retrigger|cycle timer/, 'relay', 'Module relay hẹn giờ: bật/tắt tải sau một khoảng thời gian hoặc theo chu kỳ.', 'Hẹn giờ máy bơm, quạt, đèn; chạy theo chu kỳ bật-nghỉ.', ['Bơm nước chạy 10 phút rồi nghỉ', 'Quạt thông gió theo chu kỳ', 'Đèn cầu thang tắt sau 1 phút']],
  [/relay|rơ le|ro le/, 'relay', 'Module relay: dùng tín hiệu nhỏ từ vi điều khiển để bật tắt thiết bị điện 220V hoặc DC dòng lớn.', 'Điều khiển đèn, quạt, máy bơm, khóa cửa từ Arduino, ESP32.', ['Bật tắt đèn qua điện thoại', 'Máy bơm tự chạy theo mực nước', 'Khóa cửa điện tử']],
  [/ttp223|\btouch (sensor|switch|button|relay)/, 'fn', 'Module nút cảm ứng chạm.', 'Thay nút bấm cơ bằng nút chạm, gắn được sau mặt nhựa, kính.', ['Đèn bàn chạm bật tắt', 'Công tắc chạm gắn tường', 'Nút chạm dưới mặt bàn']],

  /* ---------- Mạch chức năng ---------- */
  [/ne555|555/, 'fn', 'IC định thời 555: tạo xung, hẹn giờ, nháy đèn không cần vi điều khiển.', 'Tạo xung PWM, nháy LED, hẹn giờ đơn giản.', ['Đèn nháy cảnh báo', 'Mạch chỉnh tốc quạt PWM', 'Còi báo động đơn giản']],
  [/74hc595|shift register/, 'fn', 'IC thanh ghi dịch: thêm nhiều ngõ ra chỉ bằng 3 chân vi điều khiển.', 'Điều khiển nhiều LED, LED 7 đoạn, relay.', ['Đèn chạy nhiều LED', 'Đồng hồ LED 7 đoạn', 'Bảng relay nhiều kênh']],
  [/cd40|4017|4026|4060|4051|4511|74hc14|schmitt|counter/, 'fn', 'IC logic họ 4000/74: đếm, chia tần, giải mã, dồn kênh.', 'Mạch số không cần lập trình: đếm, đèn chạy, chọn kênh.', ['Đèn chạy LED với 4017', 'Bộ đếm sản phẩm hiển thị số', 'Xúc xắc điện tử']],
  [/mcp23017|pcf8574|pcal6416|gpio expander|i\/o expander/, 'fn', 'IC mở rộng chân I/O qua I2C.', 'Thêm nút bấm, LED, relay khi vi điều khiển thiếu chân.', ['Bàn phím ma trận nhiều nút', 'Bảng điều khiển nhiều đèn', 'Điều khiển 16 relay']],
  [/lm358|lm393|op amp|comparator|signal amplifier|signal conditioning/, 'fn', 'Mạch khuếch đại thuật toán/so sánh: khuếch đại hoặc so sánh tín hiệu cảm biến.', 'Khuếch đại tín hiệu nhỏ, tạo ngưỡng bật tắt từ cảm biến.', ['Bật đèn khi trời tối với quang trở', 'Khuếch đại tín hiệu cảm biến', 'Báo mức nước bằng so sánh']],
  [/lm3914|bar graph/, 'fn', 'IC hiển thị vạch LED theo điện áp.', 'Hiển thị mức pin, mức âm thanh bằng dãy LED.', ['Đồng hồ mức pin ắc quy', 'Đèn VU nháy theo nhạc', 'Chỉ báo mức nước']],
  [/lm567|tone decoder/, 'fn', 'IC giải mã tần số âm.', 'Phát hiện một tần số âm thanh/hồng ngoại cụ thể.', ['Công tắc vỗ tay', 'Thu tín hiệu hồng ngoại điều chế', 'Báo động theo tiếng còi']],
  [/pc817|optocoupler|tlp\d|opto/, 'fn', 'Mạch cách ly quang (opto): truyền tín hiệu qua ánh sáng, cách ly điện giữa hai mạch.', 'Bảo vệ vi điều khiển khi đọc tín hiệu 24V/220V hoặc lái MOSFET, IGBT.', ['Đọc tín hiệu có điện 220V an toàn', 'Lái MOSFET cho biến tần tự làm', 'Ngõ vào PLC tự làm']],
  [/debounce/, 'fn', 'Mạch chống dội phím/công tắc.', 'Cho tín hiệu nút bấm sạch, không đếm sai.', ['Bộ đếm bằng nút bấm', 'Công tắc hành trình máy', 'Bàn phím tự làm']],
  [/voltage reference/, 'fn', 'Mạch điện áp tham chiếu chính xác.', 'Hiệu chỉnh đồng hồ đo, ADC.', ['Kiểm tra độ chính xác đồng hồ vạn năng', 'Tham chiếu cho mạch đo', 'Hiệu chuẩn ADC']],
  [/ads1\d\d\d|\badc\b/, 'fn', 'Mạch chuyển đổi tương tự sang số (ADC) độ phân giải cao.', 'Đo điện áp, cảm biến chính xác hơn ADC có sẵn của vi điều khiển.', ['Cân điện tử chính xác', 'Đo điện áp pin chính xác', 'Ghi dữ liệu cảm biến']],
  [/rfid|nfc|rc522|pn532/, 'fn', 'Module đọc thẻ từ RFID/NFC.', 'Mở cửa, chấm công, nhận diện đồ vật bằng thẻ.', ['Khóa cửa quẹt thẻ', 'Máy chấm công thẻ từ', 'Tủ đồ mở bằng thẻ']],

  /* ---------- Cơ khí ---------- */
  [/ball ?screw|sfu\d|lead screw|t8/, 'mech', 'Vít me (bi hoặc thường): đổi chuyển động quay thành tịnh tiến chính xác.', 'Trục chuyển động máy CNC, máy in 3D, bàn trượt.', ['Trục Z máy CNC', 'Bàn trượt máy khoan', 'Máy ép mini']],
  [/linear rail|linear guide|mgn\d|v-slot|linear motion|linear roller/, 'mech', 'Ray trượt tuyến tính: dẫn hướng chuyển động thẳng êm và chính xác.', 'Làm trục máy CNC, máy in 3D, bàn trượt camera.', ['Máy CNC mini', 'Bàn trượt quay phim', 'Máy cắt laser']],
  [/gt2|gt3|htd|timing belt|belt drive|pulley/, 'mech', 'Dây đai răng và puly: truyền chuyển động chính xác giữa động cơ và trục.', 'Truyền động trục máy in 3D, CNC, băng tải nhỏ.', ['Trục X/Y máy in 3D', 'Băng tải mini', 'Bàn xoay chụp ảnh 360°']],
  [/planetary|worm|cycloidal|gearbox|hop so/, 'mech', 'Hộp số giảm tốc: giảm tốc độ, tăng lực xoắn của động cơ.', 'Tăng lực kéo cho bánh xe robot, cửa, tời, khớp robot.', ['Cửa cổng trượt', 'Khớp cánh tay robot', 'Máy quay thịt nướng']],
  [/coupl|khop noi/, 'mech', 'Khớp nối trục: nối trục động cơ với vít me hoặc trục máy.', 'Truyền lực, bù lệch tâm nhỏ giữa hai trục.', ['Nối động cơ bước với vít me', 'Nối động cơ với bơm', 'Máy tiện mini']],
  [/bearing|vong bi|rod end/, 'mech', 'Vòng bi/ổ đỡ: giúp trục quay êm, ít ma sát.', 'Đỡ trục quay, khớp chuyển động của máy.', ['Bàn xoay', 'Khớp robot', 'Trục máy cuộn dây']],
  [/rack and pinion|thanh rang/, 'mech', 'Bộ bánh răng thanh răng: đổi chuyển động quay thành thẳng.', 'Cửa trượt, trục dài máy CNC.', ['Cửa cổng trượt', 'Trục dài máy cắt', 'Bàn nâng']],
  [/geneva|scotch yoke|eccentric cam|cam mechanism|mechanism kit/, 'mech', 'Cơ cấu cơ khí cổ điển (Geneva, cam, tay quay).', 'Tạo chuyển động gián đoạn, qua lại từ động cơ quay đều.', ['Bàn chia độ dừng từng bước', 'Máy dập mini', 'Mô hình cơ khí giảng dạy']],
  [/sprocket|chain/, 'mech', 'Bộ nhông xích nhỏ.', 'Truyền lực xa giữa hai trục.', ['Xe robot bánh xích', 'Băng tải', 'Máy kéo nhỏ']],
  [/\b2020\b|extrusion|bracket|\bmount\b|clamp/, 'mech', 'Phụ kiện khung nhôm định hình, gá, kẹp.', 'Dựng khung máy, gá động cơ, kẹp ống.', ['Khung máy in 3D, CNC', 'Giá đỡ camera', 'Bàn làm việc nhôm']],

  /* ---------- Chế tạo máy ---------- */
  [/screw feeder|bowl feeder|vibratory|vibrating feeder|wire feeder/, 'mach', 'Cơ cấu cấp phôi tự động (rung, cấp vít, cấp dây).', 'Cấp chi tiết nhỏ đều đặn cho máy lắp ráp.', ['Máy bắt vít bán tự động', 'Máy đóng gói đếm ốc', 'Máy cấp dây cho máy cắt']],
  [/wire cutter|cable stripper|wire stripper/, 'mach', 'Máy cắt, tuốt dây điện tự động.', 'Cắt dây đúng chiều dài, tuốt vỏ hàng loạt.', ['Máy cắt tuốt dây cho xưởng', 'Làm bó dây điện', 'Tái chế dây đồng']],
  [/\blabel/, 'mach', 'Máy dán nhãn tự làm.', 'Dán nhãn chai, hộp đều đẹp.', ['Dán nhãn chai nước mắm, mật ong', 'Dán tem hộp sản phẩm', 'Dán mã vạch']],
  [/conveyor|bang tai/, 'mach', 'Bộ điều khiển/cơ cấu băng tải.', 'Vận chuyển, đếm sản phẩm trên dây chuyền nhỏ.', ['Băng tải đếm sản phẩm', 'Dây chuyền đóng gói mini', 'Băng tải phân loại']],
  [/filling|dispenser|doser|powder/, 'mach', 'Máy chiết rót/định lượng mini.', 'Rót chất lỏng, bột đúng lượng.', ['Máy chiết rót nước mắm, dầu', 'Máy định lượng cà phê bột', 'Máy bơm keo']],
  [/\bpress\b|stamping|heat press|injection/, 'mach', 'Máy ép/dập/ép nhựa mini.', 'Ép, dập, ép nhiệt, đúc nhựa nhỏ.', ['Máy ép áo in hình', 'Máy ép nhựa tái chế', 'Máy dập tem kim loại']],
  [/pick and place|vacuum|suction|gripper/, 'robot', 'Cơ cấu gắp (hút chân không hoặc kẹp).', 'Gắp, nhả vật trên dây chuyền hoặc cánh tay robot.', ['Robot gắp hàng', 'Máy gắp linh kiện', 'Máy xếp sản phẩm']],
  [/sorting|sorter|phan loai/, 'mach', 'Cơ cấu phân loại sản phẩm.', 'Tách sản phẩm theo màu, kích thước, tốt-xấu.', ['Máy phân loại trái cây', 'Máy phân loại hạt cà phê', 'Phân loại rác tái chế']],
  [/turntable|indexing|rotary table|slider|shutter/, 'mach', 'Bàn xoay/bàn trượt có động cơ.', 'Xoay, trượt vật theo bước chính xác.', ['Bàn xoay chụp sản phẩm 360°', 'Bàn chia độ khoan lỗ', 'Thanh trượt quay phim']],
  [/winding|coil wind/, 'mach', 'Máy quấn dây/đếm vòng.', 'Quấn biến áp, cuộn cảm, đếm vòng.', ['Quấn biến áp nhỏ', 'Quấn cuộn dây đàn guitar', 'Quấn chỉ, cuộn dây']],
  [/hot wire|foam cut/, 'mach', 'Máy cắt xốp dây nhiệt.', 'Cắt xốp theo hình.', ['Cắt chữ xốp trang trí', 'Làm mô hình xốp', 'Cắt khuôn đúc']],
  [/tube bend|tube cutter|capillary/, 'mach', 'Dụng cụ cắt, uốn ống.', 'Cắt, uốn ống đồng, ống mao cho điện lạnh.', ['Sửa máy lạnh', 'Làm hệ làm mát', 'Uốn ống trang trí']],
  [/pneumatic|khi nen/, 'mach', 'Module điều khiển xi lanh khí nén.', 'Đẩy, kẹp, dập nhanh bằng khí nén.', ['Máy dập khí nén', 'Kẹp phôi tự động', 'Cửa tự động khí nén']],

  /* ---------- Robot ---------- */
  [/(?<!df)robot arm|robotic arm|dof arm|delta/, 'robot', 'Cánh tay robot / bo điều khiển cánh tay robot.', 'Gắp, đặt, vẽ, học lập trình robot.', ['Cánh tay gắp vật theo màu', 'Robot vẽ tranh', 'Robot pha cà phê mini']],
  [/chassis|mecanum|omni|tracked|rover|mobile robot|autonomous/, 'robot', 'Khung xe robot (bánh thường, bánh xích, mecanum, đa hướng).', 'Làm robot di động: tự hành, điều khiển từ xa, chở đồ.', ['Xe robot tự hành', 'Robot chở đồ trong nhà', 'Xe trinh sát có camera']],
  [/line follow/, 'robot', 'Bo điều khiển/kit robot dò line.', 'Robot chạy theo vạch kẻ, thi đấu robot.', ['Xe dò line thi đấu', 'Xe chở hàng theo vạch trong xưởng', 'Đồ chơi giáo dục']],
  [/balanc/, 'robot', 'Bo/kit robot tự cân bằng.', 'Học điều khiển PID qua robot hai bánh tự đứng.', ['Robot hai bánh tự cân bằng', 'Xe tự cân bằng chở đồ', 'Mô hình con lắc ngược']],
  [/quadruped|spider|hexapod/, 'robot', 'Robot chân/robot nhện và mạch điều khiển servo.', 'Robot đi bộ bằng chân, học động học.', ['Robot nhện 4 chân', 'Robot chó mini', 'Mô hình học lập trình']],
  [/\bros2?\b|slam|navigation/, 'robot', 'Bo điều khiển/nền tảng robot chạy ROS.', 'Robot tự định vị, lập bản đồ, tự đi.', ['Robot tự hành trong nhà', 'Robot giao hàng trong văn phòng', 'Nghiên cứu robot']],
  [/pan tilt/, 'robot', 'Bộ quay nghiêng (pan-tilt) cho camera, cảm biến.', 'Xoay camera hai trục.', ['Camera xoay theo dõi', 'Đèn rọi tự xoay', 'Tháp laser đuổi mèo']],
  [/(?<!df)robot|\brdk\b/, 'robot', 'Linh kiện/bộ robot.', 'Làm và học lập trình robot.', ['Robot giáo dục', 'Robot tránh vật cản', 'Robot điều khiển bằng điện thoại']],

  /* ---------- Ô tô ---------- */
  [/tpms|tire pressure/, 'car', 'Cảm biến/bộ nhận áp suất lốp.', 'Theo dõi áp suất lốp, báo non hơi.', ['Màn hình áp suất lốp tự làm', 'Cảnh báo non hơi xe máy', 'Theo dõi lốp xe tải']],
  [/parking|reverse camera/, 'car', 'Mạch cảm biến/camera lùi xe.', 'Hỗ trợ lùi xe, cảnh báo va chạm.', ['Cảm biến lùi cho xe cũ', 'Camera lùi tự lắp', 'Gara báo khoảng cách']],
  [/e-?bike|pas|throttle|electric bike/, 'car', 'Bo điều khiển xe đạp điện (tay ga, trợ lực bàn đạp).', 'Chế xe đạp thường thành xe đạp điện.', ['Xe đạp trợ lực tự chế', 'Xe kéo hàng điện', 'Xe lăn điện']],
  [/motorcycle|xe may/, 'car', 'Mạch điện tử cho xe máy.', 'Nâng cấp tiện ích, an toàn cho xe máy.', ['Báo số cho xe côn tay', 'Chống trộm định vị', 'Sạc điện thoại trên xe']],
  [/\bcar\b|automotive|vehicle|truck|\bev\b|wiper|headlight|drl|alternator/, 'car', 'Mạch điện tử cho ô tô (12V/24V).', 'Thêm tính năng, giám sát, điều khiển thiết bị trên xe.', ['Đèn chạy ban ngày tự bật', 'Cảnh báo ắc quy yếu', 'Gạt mưa hẹn giờ cho xe cũ']],

  /* ---------- Đo lường ---------- */
  [/oscillos|\bdso\d*|scope|may hien song/, 'meas', 'Máy hiện sóng: vẽ dạng sóng điện áp theo thời gian.', 'Xem tín hiệu, tìm lỗi mạch, học điện tử.', ['Sửa mạch nguồn, ampli', 'Xem tín hiệu PWM, UART', 'Học điện tử tại nhà']],
  [/logic analyzer|phan tich tin hieu logic/, 'meas', 'Máy phân tích logic: ghi và giải mã tín hiệu số (I2C, SPI, UART).', 'Tìm lỗi giao tiếp giữa vi điều khiển và module.', ['Gỡ lỗi cảm biến I2C', 'Giải mã giao thức remote', 'Phân tích tín hiệu máy']],
  [/nanovna|vna|tinysa|spectrum/, 'meas', 'Máy phân tích mạng/phổ tần số vô tuyến cầm tay.', 'Đo, chỉnh ăng-ten, bộ lọc, xem phổ sóng.', ['Chỉnh ăng-ten LoRa', 'Đo bộ lọc RF', 'Tìm nguồn nhiễu sóng']],
  [/lcr|esr|component tester|transistor tester|inductance|capacitance meter/, 'meas', 'Máy đo linh kiện: tụ, cuộn cảm, điện trở, transistor, ESR.', 'Kiểm tra linh kiện tốt xấu, đọc giá trị linh kiện không rõ.', ['Kiểm tra tụ phồng khi sửa nguồn', 'Phân loại linh kiện tháo máy', 'Đo cuộn cảm tự quấn']],
  [/generator|dds|xr2206|ad98/, 'meas', 'Máy phát tín hiệu: tạo sóng sin, vuông, tam giác.', 'Thử mạch âm thanh, bộ lọc, cảm biến.', ['Thử ampli tự làm', 'Học điện tử tương tự', 'Phát xung thử động cơ']],
  [/frequency counter|tachometer|pwm signal/, 'meas', 'Máy đo tần số/vòng quay.', 'Đo tần số tín hiệu, tốc độ quay động cơ.', ['Đo tốc độ quạt, máy mài', 'Kiểm tra thạch anh', 'Chỉnh tốc motor']],
  [/cable tester|insulation|gauss|thermal imaging/, 'meas', 'Dụng cụ đo kiểm chuyên dụng.', 'Kiểm tra dây mạng, cách điện, từ trường, nhiệt độ.', ['Kiểm tra dây LAN tự bấm', 'Đo cách điện động cơ', 'Tìm điểm nóng tủ điện']],

  [/multimeter|van nang/, 'meas', 'Đồng hồ vạn năng: đo điện áp, dòng, điện trở, tụ, thông mạch.', 'Dụng cụ cơ bản để kiểm tra, sửa chữa mạch điện.', ['Kiểm tra pin, ổ cắm, dây điện', 'Sửa đồ điện gia dụng', 'Đo kiểm khi lắp mạch DIY']],
  [/datalogger|data logger|openlog/, 'meas', 'Bộ ghi dữ liệu: lưu số đo cảm biến vào thẻ nhớ hoặc gửi lên mạng.', 'Ghi lại nhiệt độ, điện áp, chuyển động theo thời gian để phân tích.', ['Ghi nhiệt độ kho lạnh cả tuần', 'Hộp đen ghi hành trình xe', 'Ghi dữ liệu thí nghiệm']],
  [/si5351|clock generator/, 'fn', 'Mạch tạo xung nhịp/tần số lập trình được (tới hàng trăm MHz).', 'Tạo tần số cho máy thu phát radio, đồng hồ cho mạch số, máy phát tín hiệu.', ['Máy phát tín hiệu RF đơn giản', 'Bộ dao động cho radio nghiệp dư', 'Nguồn xung nhịp cho FPGA']],
  [/gear motor|dong co giam toc|\bn20\b/, 'mot', 'Động cơ DC có hộp số giảm tốc nhỏ (loại N20…), một số loại tích hợp sẵn mạch điều khiển.', 'Tạo chuyển động quay chậm, khỏe cho robot nhỏ, khóa, cơ cấu.', ['Xe robot mini', 'Khóa cửa điện tử', 'Máy cho thú cưng ăn tự động']],
  /* ---------- Kit ---------- */
  [/\bkit\b/, 'kit', 'Bộ kit tự lắp ráp kèm hướng dẫn.', 'Học hàn, học điện tử, làm quà tặng, đồ chơi khoa học.', ['Lớp học STEM cho trẻ', 'Tập hàn mạch', 'Làm quà tặng tự tay lắp']],

  /* ---------- Khác ---------- */
  [/usb hub|usb-c to usb-c|cable/, 'pwr', 'Phụ kiện USB (hub, cáp).', 'Nối thêm thiết bị USB, cấp nguồn, truyền dữ liệu.', ['Bàn làm việc gọn dây', 'Cấp nguồn nhiều bo cùng lúc', 'Nối Raspberry Pi với nhiều thiết bị']],
  [/keyboard/, 'mcu', 'Bàn phím/phụ kiện nhập liệu cho máy tính nhỏ.', 'Nhập liệu cho thiết bị nhúng.', ['Máy tính bỏ túi tự làm', 'Bàn phím macro', 'Máy tính học lập trình']],
];

const FALLBACK = {
  [G.ai]: ['Thiết bị xử lý AI hoặc camera thông minh.', 'Thêm khả năng nhìn, nghe và nhận dạng cho máy móc, robot.', ['Camera nhận dạng người, vật', 'Robot nhìn và tránh vật', 'Máy phân loại bằng camera']],
  [G.bms]: ['Mạch bảo vệ và cân bằng khối pin lithium.', 'Giữ khối pin an toàn, bền khi tự đóng pin.', ['Pin xe điện tự đóng', 'Pin lưu điện mặt trời', 'Pin máy cầm tay']],
  [G.car]: ['Mạch điện tử dùng cho ô tô, xe máy.', 'Giám sát và điều khiển thiết bị trên xe.', ['Đồng hồ phụ cho xe', 'Chống trộm xe', 'Tiện ích điện cho xe cũ']],
  [G.sen]: ['Cảm biến đo một đại lượng vật lý và gửi về vi điều khiển.', 'Cho thiết bị biết môi trường xung quanh để tự phản ứng.', ['Trạm đo môi trường', 'Thiết bị cảnh báo tự động', 'Máy tự động theo cảm biến']],
  [G.cnc]: ['Linh kiện điều khiển máy CNC và tự động hóa.', 'Điều khiển chuyển động máy phay, khắc, cắt.', ['Máy CNC mini', 'Máy khắc laser', 'Máy cắt tự động']],
  [G.mech]: ['Linh kiện cơ khí truyền động chính xác.', 'Tạo chuyển động thẳng, quay chính xác cho máy.', ['Máy CNC, máy in 3D', 'Bàn trượt camera', 'Cơ cấu nâng hạ']],
  [G.dcdc]: ['Mạch đổi điện áp một chiều (hạ, tăng hoặc ổn áp).', 'Lấy đúng điện áp cần dùng từ pin, ắc quy, adapter.', ['Nguồn cho mạch điều khiển', 'Sạc thiết bị từ ắc quy', 'Nguồn bàn thí nghiệm']],
  [G.mach]: ['Cơ cấu hoặc máy nhỏ tự chế phục vụ sản xuất.', 'Tự động hóa công việc lặp lại trong xưởng nhỏ.', ['Máy cấp phôi', 'Máy đóng gói mini', 'Băng tải đếm sản phẩm']],
  [G.foc]: ['Mạch điều khiển động cơ không chổi than (BLDC).', 'Chạy động cơ BLDC êm, mạnh, chỉnh được tốc độ và lực.', ['Xe điện tự chế', 'Khớp robot', 'Gimbal']],
  [G.step]: ['Driver điều khiển động cơ bước.', 'Điều khiển vị trí chính xác trong máy in 3D, CNC.', ['Máy in 3D', 'Máy CNC mini', 'Bàn trượt tự động']],
  [G.led]: ['Mạch điều khiển đèn LED.', 'Cấp nguồn, chỉnh sáng, tạo hiệu ứng cho LED.', ['Đèn trang trí', 'Đèn chiếu sáng tự làm', 'Đèn hiệu ứng theo nhạc']],
  [G.mot]: ['Mạch điều khiển động cơ.', 'Chạy, đảo chiều, chỉnh tốc độ động cơ.', ['Xe robot', 'Cửa tự động', 'Băng tải']],
  [G.sol]: ['Dụng cụ hoặc mạch hỗ trợ hàn và sửa mạch.', 'Hàn, tháo, sửa chữa mạch điện tử.', ['Bàn sửa chữa điện tử', 'Hàn mạch SMD', 'Tái chế linh kiện']],
  [G.p3d]: ['Linh kiện cho máy in 3D.', 'Sửa, nâng cấp hoặc tự chế máy in 3D.', ['Nâng cấp máy in 3D', 'Tự chế máy in', 'In nhanh và đẹp hơn']],
  [G.iot]: ['Module kết nối không dây/mạng cho thiết bị.', 'Đưa dữ liệu cảm biến lên mạng, điều khiển từ xa.', ['Nhà thông minh', 'Giám sát từ xa', 'Điều khiển qua điện thoại']],
  [G.kit]: ['Bộ kit tự lắp ráp.', 'Học điện tử, tập hàn, làm đồ chơi khoa học.', ['Lớp STEM', 'Tập hàn', 'Quà tặng tự làm']],
  [G.aud]: ['Mạch âm thanh.', 'Khuếch đại, giải mã, xử lý âm thanh.', ['Loa Bluetooth tự làm', 'Ampli nghe nhạc', 'Máy ghi âm']],
  [G.prot]: ['Mạch bảo vệ và giám sát điện.', 'Ngắt hoặc cảnh báo khi có sự cố điện.', ['Bảo vệ thiết bị gia đình', 'Bảo vệ ắc quy', 'Bảo vệ tủ điện']],
  [G.fn]: ['Mạch chức năng điện tử.', 'Thực hiện một việc cụ thể trong mạch lớn hơn.', ['Mạch điều khiển tự làm', 'Học điện tử', 'Sửa chữa thiết bị']],
  [G.pv]: ['Linh kiện cho hệ năng lượng mặt trời.', 'Sạc, lưu trữ và dùng điện mặt trời.', ['Điện mặt trời cho vườn', 'Đèn năng lượng mặt trời', 'Trạm sạc ngoài trời']],
  [G.acdc]: ['Nguồn đổi điện 220V AC sang DC.', 'Cấp điện cho mạch từ điện lưới.', ['Nguồn tủ điều khiển', 'Nguồn công tắc thông minh', 'Nguồn LED']],
  [G.pwr]: ['Linh kiện nguồn điện và pin.', 'Cấp, đổi, đo và bảo vệ nguồn điện cho thiết bị.', ['Nguồn chạy pin', 'Sạc dự phòng tự làm', 'Nguồn bàn thí nghiệm']],
  [G.heat]: ['Linh kiện đo và điều khiển nhiệt.', 'Giữ nhiệt độ, sưởi, làm mát, bảo vệ quá nhiệt.', ['Máy ấp trứng', 'Tủ sấy', 'Tủ mát mini']],
  [G.disp]: ['Màn hình hiển thị.', 'Hiển thị số đo, hình ảnh, giao diện cho thiết bị.', ['Đồng hồ', 'Bảng điều khiển', 'Trạm thời tiết']],
  [G.plc]: ['Thiết bị điều khiển công nghiệp (PLC, I/O, Modbus).', 'Tự động hóa máy móc, tủ điện.', ['Tủ điều khiển bơm', 'Dây chuyền nhỏ', 'Giám sát nhà xưởng']],
  [G.relay]: ['Module relay/timer/logic điều khiển.', 'Bật tắt thiết bị điện theo tín hiệu, thời gian.', ['Hẹn giờ máy bơm', 'Công tắc thông minh', 'Tủ điện tự động']],
  [G.rf]: ['Module sóng vô tuyến hoặc ăng-ten.', 'Truyền nhận dữ liệu không dây.', ['Điều khiển từ xa', 'Mạng cảm biến', 'Liên lạc tầm xa']],
  [G.robot]: ['Linh kiện robot.', 'Làm và học lập trình robot.', ['Robot giáo dục', 'Robot di động', 'Cánh tay robot']],
  [G.chg]: ['Mạch sạc pin/USB.', 'Sạc pin, lấy nguồn từ củ sạc USB.', ['Sạc dự phòng', 'Thiết bị chạy pin sạc', 'Nguồn USB-C']],
  [G.meas]: ['Thiết bị đo kiểm.', 'Đo, kiểm tra và tìm lỗi mạch điện.', ['Bàn thí nghiệm tại nhà', 'Sửa chữa điện tử', 'Học điện tử']],
  [G.mcu]: ['Bo vi điều khiển/bo phát triển.', 'Làm "bộ não" cho thiết bị tự làm: đọc cảm biến, điều khiển tải.', ['Nhà thông minh', 'Robot', 'Máy tự động']],
  [G.comm]: ['Module giao tiếp dữ liệu.', 'Nối các thiết bị với nhau qua dây.', ['Mạng thiết bị công nghiệp', 'Đọc dữ liệu xe', 'Nối vi điều khiển với máy tính']],
};
const DEFAULT = ['Linh kiện điện tử dùng trong dự án DIY.', 'Ghép với vi điều khiển, nguồn và tải phù hợp để làm thiết bị tự chế.', ['Thiết bị tự động tự làm', 'Mô hình học tập', 'Sửa chữa, nâng cấp thiết bị']];

const GROUP_NAMES = Object.values(G);

// Đuôi chung mà danh mục gắn vào tên tiếng Anh theo nhóm: bỏ đi để không khớp nhầm theo tên nhóm.
const SUFFIX = /\s(robot controller module|edge ai board|circuit module|display module controller|ac dc isolated power supply|motor control board|temperature control module|interface converter module|electrical protection module|test measurement module|soldering repair module|battery bms protection board|battery charger module|rf wireless module|iot communication module|plc industrial i\/o module|relay timer control module|dc dc converter module|3d printer module|sensor module|led driver controller module|stepper motor driver|bldc foc motor driver|solar charge controller module|automotive electronics module|audio dac amplifier module|cnc motion control board|precision motion module|diy mechanism|power battery module|microcontroller development board|electronics diy kit)\s*$/;
function textOf(it) {
  const en = fold(it.nameEn || '').replace(SUFFIX, ' ');
  let vi = '';
  if (it.origin !== 'catalog') { vi = fold(it.nameVi || ''); for (const g of GROUP_NAMES) vi = vi.split(fold(g)).join(' '); }
  // Mã tham chiếu của danh mục đôi khi gắn nhầm theo nhóm (VD: RS485 cho mọi mục giao tiếp): chỉ dùng mã có trong tên.
  const refs = (it.modelRefs || []).map(fold).filter(r => it.origin !== 'catalog' || en.includes(r));
  return ' ' + [en, vi, fold((it.codes || []).join(' ')), refs.join(' '), fold(it.chip || '')].join(' ').replace(/[_/]/g, ' ') + ' ';
}

// Mô tả theo loại linh kiện. Nhóm giữ nguyên nếu mục đã có nhóm hợp lệ; mục mới lấy nhóm theo luật khớp.
function describe(it) {
  const t = textOf(it);
  const own = GROUP_NAMES.includes(it.group) ? it.group : ((it.topics || []).find(x => GROUP_NAMES.includes(x)) || '');
  // Luật khớp đầu tiên; nếu có luật khớp cùng nhóm với mục thì ưu tiên luật đó.
  let first = -1, same = -1;
  for (let i = 0; i < RULES.length; i++) {
    if (!RULES[i][0].test(t)) continue;
    if (first < 0) first = i;
    if (own && G[RULES[i][1]] === own) { same = i; break; }
  }
  const pick = same >= 0 ? same : first;
  if (pick >= 0) {
    const [, gk, c, v, p] = RULES[pick];
    return { congDung: c, viecDung: v, duAn: p.slice(), group: own || (gk ? G[gk] : ''), rule: pick };
  }
  const fb = FALLBACK[own] || DEFAULT;
  return { congDung: fb[0], viecDung: fb[1], duAn: fb[2].slice(), group: own, rule: -1 };
}

module.exports = { describe, fold, GROUPS: GROUP_NAMES, RULES };
