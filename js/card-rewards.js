// ==================== 橘豚記帳 JuTun v2.6 · 88張台灣雲端卡庫 × 分類智慧推卡引擎 ====================
(function (global) {
  const STORE_TW_CARDS_CACHE = 'jutun_v26_tw_cards_cache';
  const FALLBACK_CARDS = [{"id":"cathay_cube","bank":"國泰世華","code":"013","kind":"credit","name":"國泰 CUBE 卡","shortDesc":"權益每日切換最高 3.3% 小樹點無上限","color":"#10B981","baseRate":0.3,"bonusRate":3.3,"bonusCap":0,"unit":"點","bonusCats":["飲食","購物","日用品","娛樂","交通"],"validUntil":"2027/06/30","taskTip":"須於 CUBE App 切換對應方案（樂饗購/玩數位/趣旅行/集精選）且持有國泰帳戶","officialUrl":"https://www.cathaybk.com.tw/cathaybk/personal/product/credit-card/cards/cube/","kw":"cube 小樹點 切換 國泰"},{"id":"cathay_eva","bank":"國泰世華","code":"013","kind":"credit","name":"國泰長榮航空聯名卡","shortDesc":"指定旅遊與海外消費累哩","color":"#059669","baseRate":1.0,"bonusRate":2.0,"bonusCap":0,"unit":"點","bonusCats":["娛樂","交通"],"validUntil":"2027/06/30","taskTip":"哩程卡折算約 1%~2%，適合常搭長榮出國族群","officialUrl":"https://www.cathaybk.com.tw/","kw":"長榮 航空 哩程 國泰"},{"id":"cathay_world","bank":"國泰世華","code":"013","kind":"credit","name":"國泰世界卡","shortDesc":"高端餐飲、海外與旅遊回饋","color":"#047857","baseRate":0.8,"bonusRate":2.5,"bonusCap":0,"unit":"點","bonusCats":["飲食","娛樂"],"validUntil":"2027/06/30","taskTip":"小樹點回饋，國內外餐飲與住宿優惠佳","officialUrl":"https://www.cathaybk.com.tw/","kw":"世界卡 國泰 頂級"},{"id":"cathay_debit","bank":"國泰世華","code":"013","kind":"debit","name":"國泰 i刷金融卡（簽帳）","shortDesc":"簽帳扣款免年費，基本小額回饋","color":"#10B981","baseRate":0.5,"bonusRate":0.5,"bonusCap":0,"unit":"$","bonusCats":[],"validUntil":"2027/06/30","taskTip":"直接從國泰活存扣款，適合學生日常控管預算","officialUrl":"https://www.cathaybk.com.tw/","kw":"簽帳 金融卡 學生 國泰"},{"id":"cathay_cube_debit","bank":"國泰世華","code":"013","kind":"debit","name":"國泰青年子帳戶簽帳卡","shortDesc":"青年存錢分帳直接扣款，零超支","color":"#10B981","baseRate":0.3,"bonusRate":0.3,"bonusCap":0,"unit":"$","bonusCats":[],"validUntil":"2027/12/31","taskTip":"搭配國泰子帳戶預算控制，學生族常用","officialUrl":"https://www.cathaybk.com.tw/","kw":"國泰 子帳戶 簽帳卡 學生"},{"id":"taishin_richart","bank":"台新銀行","code":"812","kind":"credit","name":"台新 Richart 卡（7大刷）","shortDesc":"7大切換方案最高 3.3%～3.8% 台新Point","color":"#E11D48","baseRate":0.3,"bonusRate":3.3,"bonusCap":0,"unit":"點","bonusCats":["飲食","購物","交通","日用品","娛樂"],"validUntil":"2027/12/31","taskTip":"須設定台新帳戶自動扣繳，否則降至 1.3%（原新光卡友 2027 起換發適用）","officialUrl":"https://www.taishinbank.com.tw/","kw":"台新 richart 黑狗 飛狗 太陽 玫瑰 新光 切換"},{"id":"taishin_gogo","bank":"台新銀行","code":"812","kind":"credit","name":"台新 @GoGo 卡","shortDesc":"行動支付與指定網購最高 3.3%","color":"#BE123C","baseRate":0.3,"bonusRate":3.3,"bonusCap":30000,"unit":"點","bonusCats":["購物","飲食","日用品"],"validUntil":"2027/12/31","taskTip":"須綁電子帳單＋Richart 自扣享加碼","officialUrl":"https://www.taishinbank.com.tw/","kw":"黑狗 gogo linepay 蝦皮 台新"},{"id":"taishin_flygo","bank":"台新銀行","code":"812","kind":"credit","name":"台新 FlyGo 卡","shortDesc":"海外消費與交通精選最高 3.3%～5%","color":"#DC2626","baseRate":0.3,"bonusRate":3.3,"bonusCap":30000,"unit":"點","bonusCats":["交通","娛樂"],"validUntil":"2027/12/31","taskTip":"高鐵、中油直營、航空海外消費主力卡","officialUrl":"https://www.taishinbank.com.tw/","kw":"飛狗 flygo 海外 高鐵 加油 台新"},{"id":"taishin_giving","bank":"台新銀行","code":"812","kind":"credit","name":"台新玫瑰 Giving 卡","shortDesc":"節假日與海外消費 2%～3%","color":"#F43F5E","baseRate":1.0,"bonusRate":2.0,"bonusCap":150000,"unit":"點","bonusCats":["飲食","購物","日用品","娛樂"],"validUntil":"2027/12/31","taskTip":"假日刷卡免切權益，須設台新帳戶自扣","officialUrl":"https://www.taishinbank.com.tw/","kw":"玫瑰 giving 假日 台新"},{"id":"taishin_daka","bank":"台新銀行","code":"812","kind":"credit","name":"台新太陽／玫瑰卡（天天刷）","shortDesc":"超商、量販、交通與外送最高 3.3%","color":"#E11D48","baseRate":0.3,"bonusRate":3.3,"bonusCap":0,"unit":"點","bonusCats":["日用品","飲食","交通"],"validUntil":"2027/12/31","taskTip":"免搶登錄，於 Richart Life App 切換天天刷／大筆刷方案","officialUrl":"https://www.taishinbank.com.tw/","kw":"台新 太陽 玫瑰 天天刷 大筆刷 超商 全聯"},{"id":"taishin_jkopay","bank":"台新銀行","code":"812","kind":"credit","name":"台新街口聯名卡","shortDesc":"街口支付與指定精選通路最高 3% 街口幣","color":"#E11D48","baseRate":1.0,"bonusRate":3.0,"bonusCap":15000,"unit":"點","bonusCats":["飲食","日用品","居家"],"validUntil":"2027/12/31","taskTip":"綁街口支付繳費與小吃攤付款最方便","officialUrl":"https://www.taishinbank.com.tw/","kw":"台新 街口 街口幣 行動支付"},{"id":"taishin_richart_debit","bank":"台新銀行","code":"812","kind":"debit","name":"台新 Richart 綠狗簽帳卡","shortDesc":"活存直接扣款，基本 0.5% 現金回饋","color":"#E11D48","baseRate":0.5,"bonusRate":0.5,"bonusCap":0,"unit":"$","bonusCats":[],"validUntil":"2027/12/31","taskTip":"刷卡直接扣 Richart 活存，免辦信用卡即可記帳追蹤","officialUrl":"https://richart.tw/","kw":"綠狗 簽帳卡 金融卡 richart 台新 學生"},{"id":"esun_unicard","bank":"玉山銀行","code":"808","kind":"credit","name":"玉山 Unicard（任意選）","shortDesc":"百大指定通路 3%～3.5% e point","color":"#0D9488","baseRate":1.0,"bonusRate":3.5,"bonusCap":20000,"unit":"點","bonusCats":["飲食","購物","日用品","交通"],"validUntil":"2027/06/30","taskTip":"簡單選 3%／任意選 3.5%／UP 選 4.5%，須綁電子帳單＋玉山自扣","officialUrl":"https://www.esunbank.com/zh-tw/personal/credit-card/intro/bank-card/unicard","kw":"玉山 unicard 任意選 epoint"},{"id":"esun_unicard_up","bank":"玉山銀行","code":"808","kind":"credit","name":"玉山 Unicard（UP選方案）","shortDesc":"訂閱 UP 選百大通路最高 4.5%","color":"#0F766E","baseRate":1.0,"bonusRate":4.5,"bonusCap":50000,"unit":"點","bonusCats":["飲食","購物","日用品","交通","娛樂"],"validUntil":"2027/06/30","taskTip":"適合月刷超過 2 萬以上的大戶，以點數訂閱 UP 選解鎖 4.5%","officialUrl":"https://www.esunbank.com/","kw":"玉山 unicard up選 4.5%"},{"id":"esun_ubear","bank":"玉山銀行","code":"808","kind":"credit","name":"玉山 U Bear 卡","shortDesc":"網購 3%（月刷 $7,500 封頂）、指定影音 10%","color":"#0F766E","baseRate":1.0,"bonusRate":3.0,"bonusCap":7500,"unit":"$","bonusCats":["購物","3C電子","娛樂"],"validUntil":"2027/02/28","taskTip":"網購加碼 2% 上限 150 元（$7,500 封頂），刷卡金當期直接折抵","officialUrl":"https://www.esunbank.com/zh-tw/personal/credit-card/intro/bank-card/u-bear","kw":"玉山 ubear 網購 蝦皮 momo 串流"},{"id":"esun_kumamon","bank":"玉山銀行","code":"808","kind":"credit","name":"玉山熊本熊卡","shortDesc":"日本旅遊最高 8.5%，國內一般 1%","color":"#115E59","baseRate":1.0,"bonusRate":3.5,"bonusCap":10000,"unit":"$","bonusCats":["娛樂","交通"],"validUntil":"2027/06/30","taskTip":"日本指定商店與雙幣卡免 1.5% 海外手續費超好用","officialUrl":"https://www.esunbank.com/","kw":"玉山 熊本熊 日本 旅遊 雙幣"},{"id":"esun_pi","bank":"玉山銀行","code":"808","kind":"credit","name":"玉山 Pi 拍錢包卡","shortDesc":"綁 Pi 拍錢包指定通路 4% P幣","color":"#14B8A6","baseRate":1.0,"bonusRate":4.0,"bonusCap":10000,"unit":"點","bonusCats":["日用品","飲食","居家"],"validUntil":"2027/02/28","taskTip":"P 幣可折抵水電費、超商與 PChome 消費","officialUrl":"https://www.esunbank.com/","kw":"玉山 pi 拍錢包 p幣 水電"},{"id":"esun_starlux","bank":"玉山銀行","code":"808","kind":"credit","name":"玉山星宇航空聯名卡","shortDesc":"星宇購票與海外消費加速累哩","color":"#B45309","baseRate":1.0,"bonusRate":2.5,"bonusCap":0,"unit":"點","bonusCats":["娛樂","交通"],"validUntil":"2027/06/30","taskTip":"海外消費累哩折算約 2.5% 價值","officialUrl":"https://www.esunbank.com/","kw":"玉山 星宇 航空 哩程"},{"id":"esun_wallet_cc","bank":"玉山銀行","code":"808","kind":"credit","name":"玉山數位 e 卡","shortDesc":"指定咖啡、網購、綠色消費最高 3%～5%","color":"#0D9488","baseRate":0.5,"bonusRate":3.0,"bonusCap":10000,"unit":"$","bonusCats":["飲食","購物","交通"],"validUntil":"2027/06/30","taskTip":"純數位核卡免實體卡，星巴克與康是美等指定通路好用","officialUrl":"https://www.esunbank.com/","kw":"玉山 數位e卡 寵生活 輕時尚 星巴克"},{"id":"esun_debit","bank":"玉山銀行","code":"808","kind":"debit","name":"玉山簽帳金融卡","shortDesc":"活存直接扣款，不超支好安心","color":"#0D9488","baseRate":0.3,"bonusRate":0.3,"bonusCap":0,"unit":"$","bonusCats":[],"validUntil":"2027/12/31","taskTip":"直接從玉山存款帳戶扣款","officialUrl":"https://www.esunbank.com/","kw":"玉山 簽帳 金融卡"},{"id":"sinopac_dawho","bank":"永豐銀行","code":"807","kind":"credit","name":"永豐 DAWHO 大戶卡","shortDesc":"國內最高 3.5%（加碼月上限 $400）","color":"#D97706","baseRate":1.0,"bonusRate":3.5,"bonusCap":16000,"unit":"$","bonusCats":["飲食","交通","娛樂","購物"],"validUntil":"2027/06/30","taskTip":"須維持大戶等級（月均資產達門檻）＋電子帳單＋永豐自扣","officialUrl":"https://bank.sinopac.com/","kw":"永豐 大戶 dawho 外送 影城 旅遊"},{"id":"sinopac_daway","bank":"永豐銀行","code":"807","kind":"credit","name":"永豐 DAWAY 卡","shortDesc":"LINE Pay 既有戶 2%（新戶最高 6%~8%）","color":"#B45309","baseRate":0.5,"bonusRate":2.0,"bonusCap":40000,"unit":"點","bonusCats":["飲食","購物","日用品"],"validUntil":"2027/06/30","taskTip":"回饋 LINE POINTS，須設定永豐帳戶自動扣繳","officialUrl":"https://bank.sinopac.com/","kw":"永豐 daway linepay linepoints"},{"id":"sinopac_sport","bank":"永豐銀行","code":"807","kind":"credit","name":"永豐 SPORT 卡","shortDesc":"運動達標 Apple Pay / Google Pay 最高 6%","color":"#F59E0B","baseRate":1.0,"bonusRate":6.0,"bonusCap":5000,"unit":"點","bonusCats":["飲食","日用品","購物","交通"],"validUntil":"2027/06/30","taskTip":"須連汗水不白流 App 達每月卡路里目標＋自扣","officialUrl":"https://bank.sinopac.com/","kw":"永豐 sport applepay 運動 豐點"},{"id":"sinopac_green","bank":"永豐銀行","code":"807","kind":"credit","name":"永豐現金回饋 Green 卡","shortDesc":"指定綠色通路與充電交通最高 5%","color":"#10B981","baseRate":1.0,"bonusRate":5.0,"bonusCap":7500,"unit":"$","bonusCats":["交通","日用品","居家"],"validUntil":"2027/06/30","taskTip":"須綁定電子帳單，適合大眾運輸、Gogoro 與有機超市","officialUrl":"https://bank.sinopac.com/","kw":"永豐 green 綠色 交通 gogoro"},{"id":"sinopac_bibi","bank":"永豐銀行","code":"807","kind":"credit","name":"永豐幣倍卡","shortDesc":"外幣存款達標享海外與指定行動支付加碼","color":"#92400E","baseRate":1.0,"bonusRate":3.0,"bonusCap":15000,"unit":"$","bonusCats":["娛樂","購物"],"validUntil":"2027/06/30","taskTip":"雙幣卡適合海外網購與出國旅遊","officialUrl":"https://bank.sinopac.com/","kw":"永豐 幣倍卡 雙幣 海外"},{"id":"sinopac_55688","bank":"永豐銀行","code":"807","kind":"credit","name":"永豐 55688 聯名卡","shortDesc":"台灣大車隊最高 10%、當月搭車享一般 3%","color":"#EAB308","baseRate":1.0,"bonusRate":3.0,"bonusCap":10000,"unit":"點","bonusCats":["交通","飲食"],"validUntil":"2027/06/30","taskTip":"通勤搭計程車與外送餐飲 T Points 回饋","officialUrl":"https://bank.sinopac.com/","kw":"永豐 55688 台灣大車隊 計程車"},{"id":"sinopac_mit","bank":"永豐銀行","code":"807","kind":"credit","name":"永豐保倍卡","shortDesc":"國內各家保險費最高 1.2% 或分期零利率","color":"#D97706","baseRate":0.5,"bonusRate":1.2,"bonusCap":0,"unit":"$","bonusCats":["醫療","居家"],"validUntil":"2027/06/30","taskTip":"年繳保費專用卡，可選現金回饋或 12 期 0 利率","officialUrl":"https://bank.sinopac.com/","kw":"永豐 保倍卡 保費 保險"},{"id":"ctbc_linepay_cc","bank":"中國信託","code":"822","kind":"credit","name":"中信 LINE Pay 信用卡","shortDesc":"國內 1% 無上限、海外 2.8% LINE POINTS","color":"#0D9488","baseRate":1.0,"bonusRate":2.8,"bonusCap":0,"unit":"點","bonusCats":["娛樂"],"validUntil":"2027/12/31","taskTip":"指定合作商店享最高 5%~15% 加碼，點數即時入帳","officialUrl":"https://www.ctbcbank.com/","kw":"中信 中國信託 linepay 熊大"},{"id":"ctbc_uniopen","bank":"中國信託","code":"822","kind":"credit","name":"中信 uniopen 聯名卡","shortDesc":"統一集團與海外消費 OPENPOINT 加碼","color":"#0284C7","baseRate":1.0,"bonusRate":3.0,"bonusCap":0,"unit":"點","bonusCats":["飲食","日用品","娛樂"],"validUntil":"2027/06/30","taskTip":"7-11、康是美、星巴克與海外實體消費好用","officialUrl":"https://www.ctbcbank.com/","kw":"中信 uniopen openpoint 統一 7-11"},{"id":"ctbc_allme","bank":"中國信託","code":"822","kind":"credit","name":"中信 ALL ME 卡","shortDesc":"指定電商與電信最高 3%~6% 中信點","color":"#0369A1","baseRate":1.0,"bonusRate":3.0,"bonusCap":15000,"unit":"點","bonusCats":["購物","3C電子","居家"],"validUntil":"2027/06/30","taskTip":"適合 PChome、中華電信與超商消費","officialUrl":"https://www.ctbcbank.com/","kw":"中信 allme pchome 中華電信"},{"id":"ctbc_cpc","bank":"中國信託","code":"822","kind":"credit","name":"中信中油聯名卡","shortDesc":"中油 Pay 儲值加油最高 4%~6.8%","color":"#0EA5E9","baseRate":0.5,"bonusRate":4.0,"bonusCap":10000,"unit":"點","bonusCats":["交通"],"validUntil":"2027/12/31","taskTip":"機車與汽車族加油神卡，搭配中油 Pay 使用最划算","officialUrl":"https://www.ctbcbank.com/","kw":"中信 中油 加油 機車 汽車"},{"id":"ctbc_agoda","bank":"中國信託","code":"822","kind":"credit","name":"中信 Agoda 聯名卡","shortDesc":"Agoda 訂房與海外消費高回饋 A金","color":"#2563EB","baseRate":1.0,"bonusRate":4.0,"bonusCap":0,"unit":"點","bonusCats":["娛樂","交通"],"validUntil":"2027/06/30","taskTip":"常訂飯店旅遊族群專用卡","officialUrl":"https://www.ctbcbank.com/","kw":"中信 agoda 訂房 旅遊"},{"id":"ctbc_lalaport","bank":"中國信託","code":"822","kind":"credit","name":"中信 LaLaport 聯名卡","shortDesc":"館內購物餐飲最高 4%～6% 中信點","color":"#0D9488","baseRate":0.5,"bonusRate":4.0,"bonusCap":15000,"unit":"點","bonusCats":["購物","飲食"],"validUntil":"2027/06/30","taskTip":"常逛 LaLaport 百貨餐飲與停車優惠必備","officialUrl":"https://www.ctbcbank.com/","kw":"中信 lalaport 百貨 購物"},{"id":"ctbc_linepay_debit","bank":"中國信託","code":"822","kind":"debit","name":"中信 LINE Pay 簽帳金融卡","shortDesc":"活存扣款國內 1% LINE POINTS 無上限","color":"#0D9488","baseRate":1.0,"bonusRate":1.0,"bonusCap":0,"unit":"點","bonusCats":[],"validUntil":"2027/12/31","taskTip":"學生與小資族最愛簽帳卡，刷卡即時扣款並回饋 LINE POINTS","officialUrl":"https://www.ctbcbank.com/","kw":"中信 簽帳 金融卡 linepay 學生"},{"id":"fubon_costco","bank":"台北富邦","code":"012","kind":"credit","name":"富邦 Costco 聯名卡","shortDesc":"好市多店內 2%、線上 3% 好多金無上限","color":"#2563EB","baseRate":1.0,"bonusRate":2.0,"bonusCap":0,"unit":"點","bonusCats":["日用品","飲食"],"validUntil":"2027/12/31","taskTip":"好市多唯一指定聯名卡，好多金可折抵店內消費與會費","officialUrl":"https://www.fubon.com/banking/","kw":"富邦 costco 好市多 好多金"},{"id":"fubon_j","bank":"台北富邦","code":"012","kind":"credit","name":"富邦 J 卡","shortDesc":"日韓旅遊最高 3%~6%，國內一般 1%","color":"#1D4ED8","baseRate":1.0,"bonusRate":3.0,"bonusCap":20000,"unit":"點","bonusCats":["娛樂","交通"],"validUntil":"2027/06/30","taskTip":"日韓實體消費主力卡，須留意當季加碼登錄活動","officialUrl":"https://www.fubon.com/banking/","kw":"富邦 j卡 日本 韓國 旅遊"},{"id":"fubon_momo","bank":"台北富邦","code":"012","kind":"credit","name":"富邦 momo 聯名卡","shortDesc":"momo 購物網 3% mo幣無上限","color":"#EC4899","baseRate":1.0,"bonusRate":3.0,"bonusCap":0,"unit":"點","bonusCats":["購物","3C電子","日用品"],"validUntil":"2027/06/30","taskTip":"momo 站內指定品牌最高 7%，mo幣 1:1 折抵無門檻","officialUrl":"https://www.fubon.com/banking/","kw":"富邦 momo 網購 mo幣"},{"id":"fubon_openpossible","bank":"台北富邦","code":"012","kind":"credit","name":"富邦 Open Possible 聯名卡","shortDesc":"台灣大哥大電信費 3.5%~5%、一般 1%","color":"#F59E0B","baseRate":1.0,"bonusRate":3.5,"bonusCap":10000,"unit":"$","bonusCats":["居家","3C電子"],"validUntil":"2027/06/30","taskTip":"台灣大哥大用戶繳電信費與 myfone 購物神卡","officialUrl":"https://www.fubon.com/banking/","kw":"富邦 台灣大哥大 電信 openpossible"},{"id":"fubon_debit","bank":"台北富邦","code":"012","kind":"debit","name":"富邦數位帳戶簽帳卡","shortDesc":"活存直接扣款，基本 0.5% 回饋","color":"#2563EB","baseRate":0.5,"bonusRate":0.5,"bonusCap":0,"unit":"$","bonusCats":[],"validUntil":"2027/12/31","taskTip":"適合日常小額刷卡控管預算","officialUrl":"https://www.fubon.com/banking/","kw":"富邦 簽帳 金融卡"},{"id":"fubon_j_debit","bank":"台北富邦","code":"012","kind":"debit","name":"富邦 J 卡簽帳金融卡","shortDesc":"免辦信用卡享活存扣款與日韓基礎回饋","color":"#2563EB","baseRate":0.5,"bonusRate":1.0,"bonusCap":0,"unit":"$","bonusCats":["娛樂"],"validUntil":"2027/06/30","taskTip":"出國與學生無卡族適用","officialUrl":"https://www.fubon.com/banking/","kw":"富邦 j卡 簽帳卡 金融卡 學生"},{"id":"ubot_jihe","bank":"聯邦銀行","code":"803","kind":"credit","name":"聯邦吉鶴卡","shortDesc":"國內 2% 無上限、日本 QUICPay 最高 4%","color":"#E11D48","baseRate":2.0,"bonusRate":2.0,"bonusCap":0,"unit":"$","bonusCats":[],"validUntil":"2027/06/30","taskTip":"國內無腦 2%（須綁聯邦帳戶自扣），不用切權益最省心","officialUrl":"https://card.ubot.com.tw/","kw":"聯邦 吉鶴 無腦 國內 日本"},{"id":"ubot_laidian","bank":"聯邦銀行","code":"803","kind":"credit","name":"聯邦賴點卡","shortDesc":"國內最高 2%、海外 3% LINE POINTS","color":"#10B981","baseRate":1.0,"bonusRate":2.0,"bonusCap":0,"unit":"點","bonusCats":["飲食","購物","日用品"],"validUntil":"2027/06/30","taskTip":"須設定聯邦帳戶自動扣繳，部分通路須留意偶數日或登錄","officialUrl":"https://card.ubot.com.tw/","kw":"聯邦 賴點 linepoints"},{"id":"ubot_linebank","bank":"聯邦銀行","code":"803","kind":"credit","name":"聯邦 LINE Bank 聯名卡","shortDesc":"國內 1%~2%、指定網購最高 4%","color":"#059669","baseRate":1.0,"bonusRate":4.0,"bonusCap":10000,"unit":"$","bonusCats":["購物","3C電子"],"validUntil":"2027/06/30","taskTip":"指定網購（蝦皮/momo/PChome等）享加碼，須設 LINE Bank 自扣","officialUrl":"https://card.ubot.com.tw/","kw":"聯邦 linebank 網購 聯名卡"},{"id":"ubot_green","bank":"聯邦銀行","code":"803","kind":"credit","name":"聯邦綠卡","shortDesc":"生活代扣繳 3%、指定綠色消費最高 12%","color":"#16A34A","baseRate":1.0,"bonusRate":3.0,"bonusCap":10000,"unit":"$","bonusCats":["居家","交通"],"validUntil":"2027/06/30","taskTip":"水電瓦斯電信費自動代扣繳 3% 神卡","officialUrl":"https://card.ubot.com.tw/","kw":"聯邦 綠卡 水電 電信 代扣"},{"id":"ubot_happiness","bank":"聯邦銀行","code":"803","kind":"credit","name":"聯邦幸福 M 卡","shortDesc":"交通、旅遊最高 6%、保費 1.2%","color":"#E11D48","baseRate":1.0,"bonusRate":6.0,"bonusCap":5000,"unit":"$","bonusCats":["交通","娛樂","醫療"],"validUntil":"2027/06/30","taskTip":"台鐵、高鐵、客運、訂房與保險費高回饋（須電子帳單）","officialUrl":"https://card.ubot.com.tw/","kw":"聯邦 幸福m 高鐵 台鐵 旅遊 保費"},{"id":"dbs_aov","bank":"星展銀行","code":"810","kind":"credit","name":"星展傳說對決聯名卡","shortDesc":"指定外送、影音、遊戲、網購 10%（月上限 500）","color":"#DC2626","baseRate":1.2,"bonusRate":10.0,"bonusCap":5600,"unit":"點","bonusCats":["飲食","娛樂","購物"],"validUntil":"2027/06/30","taskTip":"加碼 8.8% 上限 500 點（月刷約 $5,680 封頂），外送與課金超強","officialUrl":"https://www.dbs.com.tw/","kw":"星展 傳說對決 外送 遊戲 影音 10%"},{"id":"dbs_eco","bank":"星展銀行","code":"810","kind":"credit","name":"星展 eco 永續卡","shortDesc":"國內 1.2% 無上限、海外指定國家最高 5%","color":"#16A34A","baseRate":1.2,"bonusRate":5.0,"bonusCap":20000,"unit":"點","bonusCats":["娛樂","交通"],"validUntil":"2027/06/30","taskTip":"日韓歐美星實體消費高回饋，國內無腦 1.2% 現金積點","officialUrl":"https://www.dbs.com.tw/","kw":"星展 eco 永續 海外 旅遊"},{"id":"dbs_pchome","bank":"星展銀行","code":"810","kind":"credit","name":"星展 PChome Prime 聯名卡","shortDesc":"PChome 站內最高 4%~6%","color":"#2563EB","baseRate":0.5,"bonusRate":4.0,"bonusCap":0,"unit":"點","bonusCats":["購物","3C電子"],"validUntil":"2027/06/30","taskTip":"買 3C 家電與 PChome 網購主力卡","officialUrl":"https://www.dbs.com.tw/","kw":"星展 pchome 3c 網購"},{"id":"dbs_everyday","bank":"星展銀行","code":"810","kind":"credit","name":"星展饗樂生活卡","shortDesc":"威秀影城平日 6 折、王品餐飲優惠","color":"#DC2626","baseRate":0.8,"bonusRate":2.0,"bonusCap":0,"unit":"點","bonusCats":["娛樂","飲食"],"validUntil":"2027/06/30","taskTip":"看電影與餐廳聚餐折扣主力卡","officialUrl":"https://www.dbs.com.tw/","kw":"星展 饗樂 威秀 電影 王品"},{"id":"hsbc_liveplus","bank":"滙豐銀行","code":"081","kind":"credit","name":"滙豐 Live+ 現金回饋卡","shortDesc":"餐飲、購物、娛樂最高 3.88%（自扣 +1%）","color":"#DC2626","baseRate":0.88,"bonusRate":3.88,"bonusCap":29600,"unit":"$","bonusCats":["飲食","購物","娛樂"],"validUntil":"2027/03/31","taskTip":"三大通路加碼 3%（月上限 888 元），設滙豐帳戶自扣再 +1%","officialUrl":"https://www.hsbc.com.tw/credit-cards/","kw":"滙豐 匯豐 live+ 餐飲 購物 娛樂"},{"id":"hsbc_cashback","bank":"滙豐銀行","code":"081","kind":"credit","name":"滙豐現金回饋御璽卡","shortDesc":"國內 1.22%、海外 2.22% 無上限","color":"#B91C1C","baseRate":1.22,"bonusRate":2.22,"bonusCap":0,"unit":"$","bonusCats":["娛樂"],"validUntil":"2027/03/31","taskTip":"免切換免登錄，終身無上限現金積點","officialUrl":"https://www.hsbc.com.tw/credit-cards/","kw":"滙豐 匯豐 現金回饋 無上限"},{"id":"hsbc_huizuan","bank":"滙豐銀行","code":"081","kind":"credit","name":"滙豐匯鑽卡","shortDesc":"指定行動支付與網購 3%（達標翻倍 6%）","color":"#991B1B","baseRate":1.0,"bonusRate":3.0,"bonusCap":66666,"unit":"$","bonusCats":["購物","飲食","娛樂"],"validUntil":"2027/03/31","taskTip":"街口、Uber Eats、momo 等 3%，存滿點數＋帳戶資產可翻倍折抵","officialUrl":"https://www.hsbc.com.tw/credit-cards/","kw":"滙豐 匯鑽 街口 ubereats"},{"id":"feib_happy","bank":"遠東商銀","code":"805","kind":"credit","name":"遠東快樂信用卡","shortDesc":"指定日常／LINE Pay 滿額最高 5%~6%","color":"#F59E0B","baseRate":0.5,"bonusRate":5.0,"bonusCap":6000,"unit":"$","bonusCats":["飲食","購物","日用品"],"validUntil":"2027/06/30","taskTip":"須每月線上登錄活動名額，達滿額門檻享高回饋","officialUrl":"https://www.feib.com.tw/","kw":"遠東 快樂卡 linepay 登錄"},{"id":"feib_family","bank":"遠東商銀","code":"805","kind":"credit","name":"遠東樂家+卡","shortDesc":"寵物通路最高 10%、超市／量販／健身最高 4%","color":"#EA580C","baseRate":0.5,"bonusRate":4.0,"bonusCap":12500,"unit":"$","bonusCats":["日用品","醫療","居家"],"validUntil":"2027/06/30","taskTip":"養貓養狗買飼料與家庭採買神卡（須設定遠銀帳戶自扣）","officialUrl":"https://www.feib.com.tw/","kw":"遠東 樂家 寵物 貓 超市 量販"},{"id":"feib_travel","bank":"遠東商銀","code":"805","kind":"credit","name":"遠東樂行卡","shortDesc":"交通、加油、停車與旅遊最高 3%","color":"#D97706","baseRate":0.5,"bonusRate":3.0,"bonusCap":10000,"unit":"$","bonusCats":["交通","娛樂"],"validUntil":"2027/06/30","taskTip":"須當期帳單達一般消費門檻並登錄，適合通勤與開車族","officialUrl":"https://www.feib.com.tw/","kw":"遠東 樂行 交通 加油 停車"},{"id":"first_ileo","bank":"第一銀行","code":"007","kind":"credit","name":"第一銀行 iLEO 信用卡","shortDesc":"指定行動支付與海外最高 3%~4%","color":"#EC4899","baseRate":0.5,"bonusRate":3.0,"bonusCap":10000,"unit":"$","bonusCats":["購物","飲食","日用品"],"validUntil":"2027/06/30","taskTip":"須綁電子帳單＋iLEO 帳戶自扣，單筆滿額享行動支付加碼","officialUrl":"https://card.firstbank.com.tw/","kw":"第一 一銀 ileo 行動支付 街口"},{"id":"first_living","bank":"第一銀行","code":"007","kind":"credit","name":"第一銀行義享天地聯名卡","shortDesc":"館內餐飲百貨與指定消費最高 3%","color":"#DB2777","baseRate":0.5,"bonusRate":3.0,"bonusCap":15000,"unit":"$","bonusCats":["飲食","購物"],"validUntil":"2027/06/30","taskTip":"高雄義享時尚廣場與一般餐飲好用","officialUrl":"https://card.firstbank.com.tw/","kw":"第一 一銀 義享 百貨"},{"id":"first_wonder","bank":"第一銀行","code":"007","kind":"credit","name":"第一銀行桃園市認同卡","shortDesc":"生活消費 1%、指定通路加碼","color":"#EC4899","baseRate":1.0,"bonusRate":2.0,"bonusCap":10000,"unit":"$","bonusCats":["飲食","交通"],"validUntil":"2027/06/30","taskTip":"桃園市民交通與日常消費常用卡","officialUrl":"https://card.firstbank.com.tw/","kw":"第一 一銀 桃園 市民卡"},{"id":"first_ileo_debit","bank":"第一銀行","code":"007","kind":"debit","name":"第一銀行 iLEO 簽帳卡","shortDesc":"活存直接扣款，數位帳戶小資首選","color":"#EC4899","baseRate":0.5,"bonusRate":0.5,"bonusCap":0,"unit":"$","bonusCats":[],"validUntil":"2027/12/31","taskTip":"直接從 iLEO 活存扣款","officialUrl":"https://card.firstbank.com.tw/","kw":"第一 一銀 ileo 簽帳 金融卡"},{"id":"hncb_sny","bank":"華南銀行","code":"008","kind":"credit","name":"華南 SnY 信用卡","shortDesc":"網購與指定行動支付最高 5%","color":"#E11D48","baseRate":0.5,"bonusRate":5.0,"bonusCap":6000,"unit":"$","bonusCats":["購物","飲食","日用品"],"validUntil":"2027/06/30","taskTip":"須設定 SnY 帳戶扣繳與單筆消費門檻","officialUrl":"https://www.hncb.com.tw/","kw":"華南 sny 網購 行動支付"},{"id":"hncb_rich","bank":"華南銀行","code":"008","kind":"credit","name":"華南 Rich+ 富家卡","shortDesc":"一般 1%～2%，指定藥妝／量販／醫療加碼","color":"#BE123C","baseRate":1.0,"bonusRate":3.0,"bonusCap":15000,"unit":"$","bonusCats":["日用品","醫療","居家"],"validUntil":"2027/06/30","taskTip":"適合家庭日常採買與醫療保健支出","officialUrl":"https://www.hncb.com.tw/","kw":"華南 富家卡 rich 醫療 超市"},{"id":"hncb_icash","bank":"華南銀行","code":"008","kind":"credit","name":"華南 i 網購生活卡","shortDesc":"網購最高 2.5%～3.5% 現金回饋","color":"#F43F5E","baseRate":0.5,"bonusRate":2.5,"bonusCap":10000,"unit":"$","bonusCats":["購物","3C電子"],"validUntil":"2027/06/30","taskTip":"免複雜切換的網購常青卡","officialUrl":"https://www.hncb.com.tw/","kw":"華南 i網購 網購"},{"id":"hncb_super","bank":"華南銀行","code":"008","kind":"credit","name":"華南超鑽現金回饋卡","shortDesc":"國內 1%～2%、海外 2%～4%","color":"#BE123C","baseRate":1.0,"bonusRate":2.0,"bonusCap":50000,"unit":"$","bonusCats":["飲食","購物","娛樂"],"validUntil":"2027/06/30","taskTip":"須完成華南數位帳單與自扣等指定任務享翻倍","officialUrl":"https://www.hncb.com.tw/","kw":"華南 超鑽 現金回饋"},{"id":"mega_esec","bank":"兆豐銀行","code":"017","kind":"credit","name":"兆豐 e 秒刷鈦金卡","shortDesc":"不限通路網購 3%（月刷 $10,000 封頂）","color":"#8B5CF6","baseRate":0.5,"bonusRate":3.0,"bonusCap":10000,"unit":"$","bonusCats":["購物","3C電子"],"validUntil":"2027/06/30","taskTip":"須申辦電子帳單＋兆豐帳戶自扣，網購不限名單超萬用","officialUrl":"https://www.megabank.com.tw/","kw":"兆豐 e秒刷 網購"},{"id":"mega_bt21","bank":"兆豐銀行","code":"017","kind":"credit","name":"兆豐宇宙明星 BT21 信用卡","shortDesc":"國內 1%、指定行動支付最高 3%","color":"#7C3AED","baseRate":1.0,"bonusRate":3.0,"bonusCap":10000,"unit":"$","bonusCats":["飲食","購物","日用品"],"validUntil":"2027/06/30","taskTip":"Apple Pay / LINE Pay / 街口消費好用","officialUrl":"https://www.megabank.com.tw/","kw":"兆豐 bt21 行動支付"},{"id":"mega_gogoro","bank":"兆豐銀行","code":"017","kind":"credit","name":"兆豐 Gogoro 聯名卡","shortDesc":"電池資費與門市消費最高 5%","color":"#6366F1","baseRate":0.5,"bonusRate":5.0,"bonusCap":6000,"unit":"$","bonusCats":["交通"],"validUntil":"2027/06/30","taskTip":"Gogoro 車主必備電池月租回饋卡","officialUrl":"https://www.megabank.com.tw/","kw":"兆豐 gogoro 電動車 機車"},{"id":"mega_lido","bank":"兆豐銀行","code":"017","kind":"credit","name":"兆豐利多御璽商旅卡","shortDesc":"國內 1%、海外最高 3% 現金回饋","color":"#7C3AED","baseRate":1.0,"bonusRate":3.0,"bonusCap":0,"unit":"$","bonusCats":["娛樂","交通"],"validUntil":"2027/06/30","taskTip":"海外消費與日常無上限商旅卡","officialUrl":"https://www.megabank.com.tw/","kw":"兆豐 利多 商旅 海外"},{"id":"kgi_mobuy","bank":"凱基銀行","code":"809","kind":"credit","name":"凱基魔 BUY 卡","shortDesc":"指定行動支付滿額最高 4% 現金點","color":"#2563EB","baseRate":0.7,"bonusRate":4.0,"bonusCap":9090,"unit":"點","bonusCats":["飲食","購物","日用品"],"validUntil":"2027/06/30","taskTip":"須每月登錄且當月行動支付累積滿 $3,000","officialUrl":"https://www.kgibank.com.tw/","kw":"凱基 魔buy 行動支付 applepay linepay"},{"id":"kgi_karry","bank":"凱基銀行","code":"809","kind":"credit","name":"凱基誠品聯名卡","shortDesc":"誠品書店與生活通路最高 3%~5%","color":"#1D4ED8","baseRate":0.5,"bonusRate":3.0,"bonusCap":10000,"unit":"$","bonusCats":["學習","購物","飲食"],"validUntil":"2027/06/30","taskTip":"買書、文具與誠品商場餐飲優惠","officialUrl":"https://www.kgibank.com.tw/","kw":"凱基 誠品 書店 學習"},{"id":"chb_mylove","bank":"彰化銀行","code":"009","kind":"credit","name":"彰銀 My 樂現金回饋卡","shortDesc":"指定行動支付 3.5%～6%（須月初登錄）","color":"#F59E0B","baseRate":0.5,"bonusRate":3.5,"bonusCap":6666,"unit":"$","bonusCats":["飲食","購物","日用品"],"validUntil":"2027/06/30","taskTip":"台灣 Pay / 街口 / 悠遊付等 6 大錢包須每月 1 日登錄","officialUrl":"https://www.bankchb.com/","kw":"彰銀 彰化銀行 my樂 行動支付"},{"id":"chb_mygou","bank":"彰化銀行","code":"009","kind":"credit","name":"彰銀 My 購卡","shortDesc":"週末指定網購與遊戲最高 4%～6%","color":"#D97706","baseRate":1.0,"bonusRate":4.0,"bonusCap":10000,"unit":"$","bonusCats":["購物","娛樂","3C電子"],"validUntil":"2027/06/30","taskTip":"網購與 Steam／PlayStation 等遊戲儲值好用","officialUrl":"https://www.bankchb.com/","kw":"彰銀 my購 遊戲 網購"},{"id":"scsb_minions","bank":"上海商銀","code":"011","kind":"credit","name":"上海小小兵回饋卡","shortDesc":"國內 1.234%、海外 2.234% 無腦現金回饋","color":"#EAB308","baseRate":1.23,"bonusRate":2.23,"bonusCap":0,"unit":"$","bonusCats":["娛樂"],"validUntil":"2027/06/30","taskTip":"免複雜任務，全球指定樂園另享加碼","officialUrl":"https://www.scsb.com.tw/","kw":"上海 小小兵 無腦 現金回饋"},{"id":"scsb_simple","bank":"上海商銀","code":"011","kind":"credit","name":"上海簡單卡","shortDesc":"國內 1%、中港澳日韓 3% 回饋","color":"#CA8A04","baseRate":1.0,"bonusRate":3.0,"bonusCap":0,"unit":"$","bonusCats":["娛樂","交通"],"validUntil":"2027/06/30","taskTip":"水電電信自動代扣與中港澳日韓旅遊好用","officialUrl":"https://www.scsb.com.tw/","kw":"上海 簡單卡 旅遊"},{"id":"tcb_card","bank":"合作金庫","code":"006","kind":"credit","name":"合庫卡娜赫拉聯名卡","shortDesc":"國內 1%、指定網購與行動支付 3%","color":"#EC4899","baseRate":1.0,"bonusRate":3.0,"bonusCap":10000,"unit":"$","bonusCats":["購物","飲食"],"validUntil":"2027/06/30","taskTip":"須當期帳單達一般消費門檻享指定通路加碼","officialUrl":"https://www.tcb-bank.com.tw/","kw":"合庫 合作金庫 卡娜赫拉"},{"id":"tcb_lehuo","bank":"合作金庫","code":"006","kind":"credit","name":"合庫樂活卡","shortDesc":"醫療、有機超市與台鐵高鐵最高 5%","color":"#10B981","baseRate":1.0,"bonusRate":5.0,"bonusCap":6000,"unit":"$","bonusCats":["醫療","交通","日用品"],"validUntil":"2027/06/30","taskTip":"長輩看診掛號、買藥局保健品與搭台鐵高鐵超實用","officialUrl":"https://www.tcb-bank.com.tw/","kw":"合庫 樂活 醫療 藥局 高鐵 台鐵"},{"id":"sunny_yaojing","bank":"陽信銀行","code":"108","kind":"credit","name":"陽信曜晶卡","shortDesc":"國內 0.6%、海外 2.5% 無上限現金紅利","color":"#6366F1","baseRate":0.6,"bonusRate":2.5,"bonusCap":0,"unit":"$","bonusCats":["娛樂"],"validUntil":"2027/06/30","taskTip":"海外消費免上限，適合出國與海外訂閱","officialUrl":"https://www.sunnybank.com.tw/","kw":"陽信 曜晶 海外"},{"id":"sunny_jcb","bank":"陽信銀行","code":"108","kind":"credit","name":"陽信 JCB 晶緻卡","shortDesc":"日本旅遊與指定餐飲最高 3%","color":"#4F46E5","baseRate":1.0,"bonusRate":3.0,"bonusCap":15000,"unit":"$","bonusCats":["飲食","娛樂"],"validUntil":"2027/06/30","taskTip":"JCB 悠遊聯名自動加值活動常客","officialUrl":"https://www.sunnybank.com.tw/","kw":"陽信 jcb 日本 悠遊卡"},{"id":"sc_linebank","bank":"渣打銀行","code":"052","kind":"credit","name":"渣打 LINE Bank 聯名卡","shortDesc":"國內 1%~2%、海外 2%~3% 現金回饋","color":"#059669","baseRate":1.0,"bonusRate":2.0,"bonusCap":0,"unit":"$","bonusCats":["飲食","購物","日用品","交通"],"validUntil":"2027/06/30","taskTip":"綁定 LINE Bank 自動扣繳享國內外無腦回饋","officialUrl":"https://www.sc.com/tw/","kw":"渣打 linebank 無腦 現金"},{"id":"sc_cashback","bank":"渣打銀行","code":"052","kind":"credit","name":"渣打現金回饋御璽卡","shortDesc":"國內外一般消費 1.88% 無上限","color":"#047857","baseRate":1.88,"bonusRate":1.88,"bonusCap":0,"unit":"$","bonusCats":[],"validUntil":"2027/06/30","taskTip":"老牌無腦刷卡首選，回饋滿額可隨時折抵帳單","officialUrl":"https://www.sc.com/tw/","kw":"渣打 現金回饋 1.88 無上限"},{"id":"rakuten_panda","bank":"樂天信用卡","code":"816","kind":"credit","name":"樂天 Panda J 卡","shortDesc":"國內最高 1.5%、日韓泰旅遊最高 5%","color":"#DC2626","baseRate":1.0,"bonusRate":5.0,"bonusCap":15000,"unit":"$","bonusCats":["娛樂","交通"],"validUntil":"2027/06/30","taskTip":"日韓泰實體消費高回饋，國內免年費好養","officialUrl":"https://www.card.rakuten.com.tw/","kw":"樂天 panda 日本 韓國 泰國 旅遊"},{"id":"bot_gold","bank":"台灣銀行","code":"004","kind":"credit","name":"臺銀金采卡","shortDesc":"一般消費 1.2% 無上限現金回饋","color":"#D97706","baseRate":1.2,"bonusRate":1.2,"bonusCap":0,"unit":"$","bonusCats":[],"validUntil":"2027/06/30","taskTip":"公股老牌穩健現金回饋，適合軍公教與薪轉戶","officialUrl":"https://www.bot.com.tw/","kw":"台銀 台灣銀行 臺銀 金采卡 公股"},{"id":"landbank_icash","bank":"土地銀行","code":"005","kind":"credit","name":"土銀 icash2.0 聯名卡","shortDesc":"一般消費 1%、指定通路加碼","color":"#059669","baseRate":1.0,"bonusRate":2.0,"bonusCap":10000,"unit":"$","bonusCats":["日用品","飲食"],"validUntil":"2027/06/30","taskTip":"土銀薪轉與房貸戶常用卡片","officialUrl":"https://www.landbank.com.tw/","kw":"土銀 土地銀行 icash 公股"},{"id":"tbb_hokii","bank":"臺灣企銀","code":"050","kind":"credit","name":"臺企銀永續生活卡","shortDesc":"國內 0.5%～2.5%、海外最高 3.5%","color":"#EA580C","baseRate":0.5,"bonusRate":2.5,"bonusCap":25000,"unit":"$","bonusCats":["飲食","交通","購物"],"validUntil":"2027/06/30","taskTip":"須綁定 Hokii 數位帳戶享加碼 2%","officialUrl":"https://www.tbb.com.tw/","kw":"台企銀 臺灣企銀 hokii 永續生活"},{"id":"linebank_fast","bank":"LINE Bank","code":"824","kind":"debit","name":"LINE Bank 快點卡（簽帳）","shortDesc":"基本 0.5%～1%＋指定時段餐飲/網購加碼","color":"#10B981","baseRate":0.5,"bonusRate":3.0,"bonusCap":5000,"unit":"點","bonusCats":["飲食","購物"],"validUntil":"2027/06/30","taskTip":"純網銀人氣簽帳卡，即時扣款並回饋 LINE POINTS（須留意當期快點權益）","officialUrl":"https://www.linebank.com.tw/","kw":"linebank 快點卡 簽帳卡 金融卡 學生 純網銀"},{"id":"nextbank_jiang","bank":"將來銀行","code":"823","kind":"debit","name":"將來銀行將將卡（簽帳）","shortDesc":"國內 1%、指定通路最高 3.5% N點","color":"#F59E0B","baseRate":1.0,"bonusRate":3.5,"bonusCap":8000,"unit":"點","bonusCats":["飲食","交通","購物"],"validUntil":"2027/06/30","taskTip":"1 N點 = 1 元可直接折抵刷卡金，學生與小資族必備","officialUrl":"https://www.nextbank.com.tw/","kw":"將來銀行 將將卡 簽帳卡 金融卡 學生 純網銀"},{"id":"obank_debit","bank":"王道銀行","code":"048","kind":"debit","name":"王道銀行簽帳金融卡","shortDesc":"國內 1% 無上限＋指定交通/外送/環保加碼","color":"#EA580C","baseRate":1.0,"bonusRate":3.0,"bonusCap":10000,"unit":"$","bonusCats":["交通","飲食"],"validUntil":"2027/06/30","taskTip":"現金直接匯入帳戶，高利活存搭配日常刷卡很方便","officialUrl":"https://www.o-bank.com/","kw":"王道 obank 簽帳卡 金融卡 現金回饋 學生"},{"id":"post_visa_debit","bank":"中華郵政","code":"700","kind":"debit","name":"郵局 VISA 金融卡（簽帳）","shortDesc":"國內 0.6% 現金回饋無上限","color":"#16A34A","baseRate":0.6,"bonusRate":0.6,"bonusCap":0,"unit":"$","bonusCats":[],"validUntil":"2027/12/31","taskTip":"全台最多學生與長輩擁有的郵局金融卡，免年費直接扣款","officialUrl":"https://www.post.gov.tw/","kw":"郵局 中華郵政 visa 金融卡 簽帳卡 學生 長輩"},{"id":"rakuten_bank_debit","bank":"樂天國際銀行","code":"826","kind":"debit","name":"樂天網銀簽帳金融卡","shortDesc":"活存直接扣款，搭配行動支付日常消費","color":"#DC2626","baseRate":0.5,"bonusRate":1.0,"bonusCap":0,"unit":"$","bonusCats":["購物"],"validUntil":"2027/06/30","taskTip":"純網銀帳戶直扣，日本提款與日常支付方便","officialUrl":"https://www.rakuten-bank.com.tw/","kw":"樂天網銀 純網銀 簽帳卡 金融卡"}];

  const QUICK_FALLBACK_TEMPLATES = [
    { id: 'tpl_flat2',  emoji: '💳', title: '無腦 2% 現金卡',      desc: '不限分類 2% 無上限',         group: 'credit', color: '#0D9488', baseRate: 2,   bonusRate: 2,   bonusCap: 0,     unit: '$', bonusCats: [] },
    { id: 'tpl_shop3',  emoji: '🛍️', title: '網購/支付 3% 有上限', desc: '指定分類 3%（上限 $10,000）', group: 'credit', color: '#E11D48', baseRate: 0.5, bonusRate: 3,   bonusCap: 10000, unit: '$', bonusCats: ['購物','飲食','日用品'] },
    { id: 'tpl_move4',  emoji: '⛽', title: '交通/加油專用卡',     desc: '交通 4%（上限 $8,000）',      group: 'credit', color: '#2563EB', baseRate: 0.5, bonusRate: 4,   bonusCap: 8000,  unit: '$', bonusCats: ['交通'] },
    { id: 'tpl_plain0', emoji: '🏦', title: '純記帳 0% 卡片',      desc: '單純記錄消費不計回饋',        group: 'bank',   color: '#64748B', baseRate: 0,   bonusRate: 0,   bonusCap: 0,     unit: '$', bonusCats: [] }
  ];

  let cardDirectory = [...FALLBACK_CARDS];
  let dirKindFilter = 'all';
  let dirBankFilter = '';
  let dirSearchQuery = '';
  let _modalBonusCats = [];

  async function loadCloudCardDirectory() {
    try {
      const cached = JSON.parse(localStorage.getItem(STORE_TW_CARDS_CACHE) || 'null');
      if (cached && Array.isArray(cached.cards) && cached.cards.length >= 20) {
        cardDirectory = cached.cards;
      }
    } catch {}
    try {
      const res = await fetch('./data/tw-cards.json?v=2.6.4', { cache: 'no-cache' });
      if (res && res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.cards) && data.cards.length) {
          cardDirectory = data.cards;
          localStorage.setItem(STORE_TW_CARDS_CACHE, JSON.stringify({ updatedAt: data.updatedAt || '2027-01-01', cards: data.cards }));
        }
      }
    } catch {}
  }

  function isRewardAccount(acc) {
    if (!acc) return false;
    if (acc.group !== 'credit' && acc.group !== 'bank') return false;
    return Number(acc.cashbackRate || 0) > 0 || Number(acc.baseRate || 0) > 0 || Number(acc.cashbackCap || 0) > 0;
  }

  function fmtRewardVal(val, unit = '$') {
    const n = Math.round(Number(val || 0));
    return unit === '點' ? `${n.toLocaleString('zh-TW')} 點` : fmtMoney(n);
  }

  function calcCardRewardStats(acc, year = viewYear, month = viewMonth, useCycle = false) {
    const hasBonusCats = Array.isArray(acc.bonusCats) && acc.bonusCats.length > 0;
    const bonusRate = Number(acc.cashbackRate || 0);
    const baseRate = (acc.baseRate !== undefined && acc.baseRate !== null && acc.baseRate !== '')
      ? Number(acc.baseRate || 0)
      : (hasBonusCats ? 0 : bonusRate);
    const cap = Number(acc.cashbackCap || 0);
    const unit = acc.rewardUnit === '點' ? '點' : '$';

    const cyc = useCycle ? getCycleDateRange(year, month) : null;
    let bonusSpent = 0;
    let generalSpent = 0;

    (transactions || []).forEach(t => {
      if (t.type !== 'expense' || t.accountId !== acc.id) return;
      if (useCycle) {
        if (!isTxInCycle(t, cyc)) return;
      } else {
        const d = parseLocalDate(t.date);
        if (!d || d.getFullYear() !== year || d.getMonth() !== month) return;
      }
      const amt = Number(t.amount || 0);
      const isBonusCat = !hasBonusCats || acc.bonusCats.includes(t.category);
      if (isBonusCat) bonusSpent += amt;
      else generalSpent += amt;
    });

    const monthSpent = bonusSpent + generalSpent;
    const bonusEligible = cap > 0 ? Math.min(bonusSpent, cap) : bonusSpent;
    const bonusOverflow = cap > 0 ? Math.max(0, bonusSpent - cap) : 0;

    const bonusReward = bonusRate > 0 ? (bonusEligible * bonusRate) / 100 : 0;
    const generalReward = baseRate > 0 ? ((generalSpent + bonusOverflow) * baseRate) / 100 : 0;
    const estReward = Math.round(bonusReward + generalReward);

    const capPct = cap > 0 ? Math.min(100, Math.round((bonusSpent / cap) * 100)) : 0;
    const remaining = cap > 0 ? Math.max(0, cap - bonusSpent) : null;

    return {
      rate: bonusRate || baseRate,
      bonusRate,
      baseRate,
      cap,
      unit,
      hasBonusCats,
      bonusCats: acc.bonusCats || [],
      monthSpent,
      bonusSpent,
      generalSpent,
      eligible: bonusEligible,
      estReward,
      capPct,
      remaining
    };
  }

  function simulateTxRewardForCard(acc, category, amount) {
    if (!isRewardAccount(acc)) return null;
    const st = calcCardRewardStats(acc, viewYear, viewMonth, true);
    const amt = amount > 0 ? amount : 1000;
    const isBonusHit = st.bonusRate > 0 && (!st.hasBonusCats || st.bonusCats.includes(category));
    let est = 0;
    let effRate = st.baseRate;
    let statusTag = '';
    let capWarning = false;

    if (isBonusHit) {
      if (st.cap > 0) {
        const rem = Math.max(0, st.cap - st.bonusSpent);
        if (rem <= 0) {
          est = (amt * st.baseRate) / 100;
          effRate = st.baseRate;
          statusTag = '加碼已封頂';
          capWarning = true;
        } else if (amt <= rem) {
          est = (amt * st.bonusRate) / 100;
          effRate = st.bonusRate;
          statusTag = `${category} ${st.bonusRate}% · 剩${fmtMoney(rem)}`;
        } else {
          est = (rem * st.bonusRate + (amt - rem) * st.baseRate) / 100;
          effRate = Number(((est / amt) * 100).toFixed(2));
          statusTag = `部分超上限(剩${fmtMoney(rem)})`;
          capWarning = true;
        }
      } else {
        est = (amt * st.bonusRate) / 100;
        effRate = st.bonusRate;
        statusTag = `${category} ${st.bonusRate}% 無上限`;
      }
    } else {
      est = (amt * st.baseRate) / 100;
      effRate = st.baseRate;
      statusTag = st.baseRate > 0 ? `一般 ${st.baseRate}%` : '此分類無加碼';
    }

    return {
      acc,
      est: Math.round(est),
      estExact: est,
      effRate,
      isBonusHit,
      capWarning,
      unit: st.unit,
      remaining: st.remaining,
      statusTag
    };
  }

  function renderQaCardRecommendation(category, amount) {
    const bar = document.getElementById('qaCardRecBar');
    if (!bar) return;
    if (document.body.classList.contains('ui-simple-mode') || (typeof qaType !== 'undefined' && qaType !== 'expense')) {
      bar.style.display = 'none';
      return;
    }
    const evals = (accounts || [])
      .map(a => simulateTxRewardForCard(a, category, amount))
      .filter(r => r && r.effRate > 0)
      .sort((a, b) => b.estExact - a.estExact || b.effRate - a.effRate);

    if (!evals.length) {
      bar.style.display = 'none';
      return;
    }
    const best = evals[0];
    const curAccId = document.getElementById('qaAccount')?.value || '';
    const isAlreadyBest = curAccId === best.acc.id;
    const rewardPreview = amount > 0
      ? `預估 +${fmtRewardVal(best.est, best.unit)}`
      : `${best.effRate}%${best.unit === '點' ? '點數' : '現金'}`;

    bar.style.display = 'flex';
    bar.className = `qa-card-rec-bar ${isAlreadyBest ? 'matched' : ''}`;
    bar.innerHTML = `
      <div style="flex:1;min-width:0;">
        <div style="font-size:11.5px;font-weight:800;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
          👑 ${isAlreadyBest ? '已選最划算：' : '推薦改刷：'}<span style="color:var(--accent);">${escapeHtml(best.acc.name)}</span>
        </div>
        <div style="font-size:10.5px;color:var(--text-sec);margin-top:1px;">
          ${best.statusTag} · <strong style="color:var(--income);">${rewardPreview}</strong>
        </div>
      </div>
      ${isAlreadyBest
        ? '<span class="badge green" style="flex-shrink:0;">✓ 最優</span>'
        : `<button type="button" class="mini-btn ok" style="flex-shrink:0;" onclick="selectQaAccount('${escapeHtml(best.acc.id)}')">套用</button>`}`;
  }

  function buildQaCardHintHtml(acc, category, amount, bestAccId = '') {
    if (document.body.classList.contains('ui-simple-mode')) return '';
    if (acc.group !== 'credit' && acc.group !== 'bank') return '';
    const hints = [];
    if (typeof qaType !== 'undefined' && qaType === 'expense' && isRewardAccount(acc)) {
      const sim = simulateTxRewardForCard(acc, category, amount);
      if (sim) {
        const crown = (bestAccId && bestAccId === acc.id && sim.effRate > 0) ? '👑' : '';
        if (sim.isBonusHit && !sim.capWarning) {
          hints.push(`${crown}${sim.effRate}%${sim.remaining !== null ? '·剩' + fmtMoney(sim.remaining) : ''}`);
        } else if (sim.capWarning) {
          hints.push(sim.remaining === 0 ? '🎁已滿額' : `⚠️剩${fmtMoney(sim.remaining)}`);
        } else if (sim.effRate > 0) {
          hints.push(`${crown}一般${sim.effRate}%`);
        } else {
          hints.push('無加碼');
        }
      }
    }
    if (acc.group === 'credit') {
      const bDay = parseInt(acc.billingDay || 0, 10);
      if (bDay >= 1 && bDay <= 28) {
        const todayD = new Date().getDate();
        const daysSinceBill = (todayD - bDay + 31) % 31;
        const daysToBill = daysUntilBillingDay(bDay);
        if (daysSinceBill >= 0 && daysSinceBill <= 3) hints.push('✨剛結帳');
        else if (daysToBill <= 3) hints.push(`⏳${daysToBill}天結帳`);
      }
    }
    return hints.length ? `<div class="qa-acc-hint">${hints.join(' · ')}</div>` : '';
  }

  function getBestCardIdForExpense(category, amount) {
    if (typeof qaType !== 'undefined' && qaType !== 'expense') return '';
    const evals = (accounts || [])
      .map(a => simulateTxRewardForCard(a, category, amount))
      .filter(r => r && r.effRate > 0)
      .sort((a, b) => b.estExact - a.estExact || b.effRate - a.effRate);
    return evals.length ? evals[0].acc.id : '';
  }

  function setModalBonusCats(cats) {
    _modalBonusCats = Array.isArray(cats) ? [...cats] : [];
    renderAccBonusCatsChips();
  }

  function getModalBonusCats() {
    return [..._modalBonusCats];
  }

  function toggleAccBonusCat(catId) {
    if (catId === '__ALL__') {
      _modalBonusCats = [];
    } else {
      const idx = _modalBonusCats.indexOf(catId);
      if (idx >= 0) _modalBonusCats.splice(idx, 1);
      else _modalBonusCats.push(catId);
    }
    renderAccBonusCatsChips();
  }

  function renderAccBonusCatsChips() {
    const box = document.getElementById('accBonusCatsBox');
    if (!box) return;
    const allCats = (typeof getAllCats === 'function') ? getAllCats('expense') : [];
    const isAll = _modalBonusCats.length === 0;
    const allBtn = `<button type="button" class="chip ${isAll ? 'active' : ''}" style="padding:5px 9px;font-size:11.5px;" onclick="toggleAccBonusCat('__ALL__')">✨ 全通路適用</button>`;
    const catBtns = allCats.map(c => {
      const on = _modalBonusCats.includes(c.id);
      return `<button type="button" class="chip ${on ? 'active' : ''}" style="padding:5px 9px;font-size:11.5px;" onclick="toggleAccBonusCat('${escapeHtml(c.id)}')">${c.emoji} ${escapeHtml(c.id)}</button>`;
    }).join('');
    box.innerHTML = allBtn + catBtns;
  }

  function reverseCalcCashbackCap() {
    const bonusRate = parseFloat(document.getElementById('accCashbackRate')?.value) || 0;
    const baseRate = parseFloat(document.getElementById('accBaseRate')?.value) || 0;
    if (!(bonusRate > 0)) {
      showToast('請先填寫「指定加碼回饋率 (%)」，再點反推上限喔！');
      return;
    }
    const maxRwStr = prompt(`請輸入銀行公告的「每月最高回饋元數 / 點數」（例：300）：`);
    if (maxRwStr === null) return;
    const maxRw = parseFloat(maxRwStr);
    if (!(maxRw > 0)) { showToast('請輸入大於 0 的數字'); return; }
    const diffRate = (bonusRate > baseRate && baseRate > 0) ? (bonusRate - baseRate) : bonusRate;
    const useDiff = (bonusRate > baseRate && baseRate > 0)
      ? confirm(`銀行公告的 ${maxRw} 元上限是針對「加碼差額 ${diffRate.toFixed(2)}%」計算嗎？\n\n• 按「確定」：用加碼差額 ${diffRate.toFixed(2)}% 反推 ➔ 刷卡上限 $${Math.round(maxRw / (diffRate / 100)).toLocaleString()}\n• 按「取消」：用總回饋 ${bonusRate}% 反推 ➔ 刷卡上限 $${Math.round(maxRw / (bonusRate / 100)).toLocaleString()}`)
      : false;
    const divisor = useDiff ? diffRate : bonusRate;
    const cap = Math.round(maxRw / (divisor / 100));
    const inp = document.getElementById('accCashbackCap');
    if (inp) inp.value = String(cap);
    showToast(`🧮 已反推每月加碼刷卡上限：$${cap.toLocaleString()}`);
  }

  function searchAccCardBenefitOnline() {
    const name = (document.getElementById('accName')?.value || '').trim();
    const url = (document.getElementById('accOfficialUrl')?.value || '').trim();
    if (url && /^https?:\/\//i.test(url)) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    const q = encodeURIComponent(`${name || '台灣信用卡'} 2027 信用卡 回饋 上限`);
    window.open(`https://www.google.com/search?q=${q}`, '_blank', 'noopener,noreferrer');
  }

  function openCardDirectoryModal(presetKind = 'all') {
    dirKindFilter = presetKind;
    dirBankFilter = '';
    dirSearchQuery = '';
    const inp = document.getElementById('cardDirSearchInput');
    if (inp) inp.value = '';
    renderCardDirectoryModal();
    document.getElementById('cardDirModal')?.classList.add('open');
  }

  function closeCardDirectoryModal() {
    document.getElementById('cardDirModal')?.classList.remove('open');
  }

  function setCardDirKind(kind) {
    dirKindFilter = kind;
    dirBankFilter = '';
    renderCardDirectoryModal();
  }

  function setCardDirBank(bank) {
    dirBankFilter = (dirBankFilter === bank) ? '' : bank;
    renderCardDirectoryModal();
  }

  function onCardDirSearch(val) {
    dirSearchQuery = String(val || '').trim();
    renderCardDirectoryModal();
  }

  function renderCardDirectoryModal() {
    const allCount = cardDirectory.length;
    const creditCount = cardDirectory.filter(c => c.kind === 'credit').length;
    const debitCount = cardDirectory.filter(c => c.kind === 'debit').length;
    const tabAll = document.getElementById('cardDirTabAll');
    const tabCr = document.getElementById('cardDirTabCredit');
    const tabDb = document.getElementById('cardDirTabDebit');
    if (tabAll) { tabAll.textContent = `全部 (${allCount})`; tabAll.classList.toggle('active', dirKindFilter === 'all'); }
    if (tabCr)  { tabCr.textContent = `💳 信用卡 (${creditCount})`; tabCr.classList.toggle('active', dirKindFilter === 'credit'); }
    if (tabDb)  { tabDb.textContent = `🏦 簽帳卡 (${debitCount})`; tabDb.classList.toggle('active', dirKindFilter === 'debit'); }

    const kindFiltered = cardDirectory.filter(c => dirKindFilter === 'all' || c.kind === dirKindFilter);

    const bankBox = document.getElementById('cardDirBankStrip');
    if (bankBox) {
      const banks = Array.from(new Set(kindFiltered.map(c => c.bank)));
      bankBox.innerHTML =
        `<button type="button" class="chip ${!dirBankFilter ? 'active' : ''}" style="padding:5px 10px;font-size:11.5px;" onclick="setCardDirBank('')">全部銀行 (${banks.length})</button>` +
        banks.map(b => `<button type="button" class="chip ${dirBankFilter === b ? 'active' : ''}" style="padding:5px 10px;font-size:11.5px;" onclick="setCardDirBank('${escapeHtml(b)}')">${escapeHtml(b)}</button>`).join('');
    }

    const noticeBox = document.getElementById('cardDirSpecialNotice');
    if (noticeBox) {
      if (/新光|skbank/i.test(dirSearchQuery)) {
        noticeBox.style.display = 'block';
        noticeBox.innerHTML = `💡 <strong>2027 原新光銀行卡友提醒：</strong>新光銀行信用卡已於 2027/1/1 併入<strong>台新銀行</strong>並換發對應卡片，請直接選用下方「台新 Richart 卡（7大刷）」或依新卡面選擇！`;
      } else {
        noticeBox.style.display = 'none';
      }
    }

    const q = dirSearchQuery.toLowerCase();
    const list = kindFiltered.filter(c => {
      if (dirBankFilter && c.bank !== dirBankFilter) return false;
      if (!q) return true;
      const hay = `${c.bank} ${c.code} ${c.name} ${c.shortDesc} ${c.kw} ${(c.bonusCats || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });

    const listEl = document.getElementById('cardDirList');
    if (!listEl) return;

    if (!list.length) {
      const qEsc = escapeHtml(dirSearchQuery);
      listEl.innerHTML = `
        <div class="card-dir-empty">
          <div style="font-size:26px;margin-bottom:4px;">🍊</div>
          <div style="font-size:14px;font-weight:800;color:var(--text);">卡庫暫時找不到「${qEsc}」</div>
          <div style="font-size:12px;color:var(--text-sec);margin-top:3px;">沒關係！3 秒用通用模板快速建立，或直接查 2027 最新權益：</div>
          <div class="card-dir-tpl-grid">
            ${QUICK_FALLBACK_TEMPLATES.map(t => `
              <button type="button" class="card-dir-tpl-btn" onclick="applyFallbackCardTemplate('${t.id}')">
                <div style="font-size:13px;font-weight:800;">${t.emoji} ${t.title}</div>
                <div style="font-size:10.5px;color:var(--text-sec);margin-top:2px;">${t.desc}</div>
              </button>`).join('')}
          </div>
          <div class="btn-row" style="margin-top:10px;">
            <button type="button" class="btn btn-soft" style="min-height:38px;font-size:12px;" onclick="googleSearchMissingCard()">🔍 Google 查 2027 回饋</button>
            <button type="button" class="btn btn-primary" style="min-height:38px;font-size:12px;" onclick="wishMissingCard()">📩 許願加入卡庫</button>
          </div>
        </div>`;
      return;
    }

    listEl.innerHTML = list.map(c => {
      const rateBadge = c.bonusRate > c.baseRate
        ? `最高 ${c.bonusRate}% ${c.unit === '點' ? '點數' : '現金'}`
        : `${c.baseRate}% 無腦`;
      const capTxt = c.bonusCap > 0 ? `上限 ${fmtMoney(c.bonusCap)}` : '無上限';
      const catsTxt = (c.bonusCats && c.bonusCats.length) ? c.bonusCats.join('・') : '全通路適用';
      return `
        <div class="card-dir-item" onclick="applyCloudCardPreset('${c.id}')">
          <div class="card-dir-dot" style="background:${c.color}">${c.kind === 'credit' ? '💳' : '🏦'}</div>
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <strong style="font-size:13.5px;color:var(--text);">${escapeHtml(c.name)}</strong>
              <span class="badge ${c.kind === 'credit' ? 'blue' : 'green'}">${rateBadge}</span>
            </div>
            <div style="font-size:11.5px;color:var(--text-sec);margin-top:2px;">${escapeHtml(c.shortDesc)}</div>
            <div style="font-size:10.5px;color:var(--text-muted);margin-top:3px;">
              ${escapeHtml(c.bank)} · ${capTxt} · ${escapeHtml(catsTxt)} · 至 ${c.validUntil}
            </div>
          </div>
          <span style="color:var(--accent);font-weight:800;font-size:13px;flex-shrink:0;">帶入 ›</span>
        </div>`;
    }).join('') + `
      <div style="text-align:center;padding:12px 4px 4px;">
        <div style="font-size:11.5px;color:var(--text-sec);margin-bottom:7px;">找不到你的冷門聯名卡？</div>
        <div class="btn-row">
          <button type="button" class="btn btn-soft" style="min-height:36px;font-size:12px;" onclick="closeCardDirectoryModal();openAccountModal()">✏️ 手動自訂卡片</button>
          <button type="button" class="btn btn-gray" style="min-height:36px;font-size:12px;" onclick="wishMissingCard()">📩 許願新增卡片</button>
        </div>
      </div>`;
  }

  function applyCloudCardPreset(cardId) {
    const card = cardDirectory.find(c => c.id === cardId);
    if (!card) return;
    closeCardDirectoryModal();
    const isModalOpen = document.getElementById('accountModal')?.classList.contains('open');
    if (!isModalOpen) openAccountModal();

    document.getElementById('accName').value = card.name;
    document.getElementById('accGroup').value = card.kind === 'credit' ? 'credit' : 'bank';
    document.getElementById('accColor').value = card.color || '#0D9488';
    document.getElementById('accBaseRate').value = card.baseRate || 0;
    document.getElementById('accCashbackRate').value = card.bonusRate || 0;
    document.getElementById('accCashbackCap').value = card.bonusCap || 0;
    document.getElementById('accRewardUnit').value = card.unit === '點' ? '點' : '$';
    document.getElementById('accOfficialUrl').value = card.officialUrl || '';
    document.getElementById('accTaskTip').value = card.taskTip || '';
    setModalBonusCats(card.bonusCats || []);
    toggleCreditFields();

    const tipBox = document.getElementById('accCardTaskTipBox');
    if (tipBox) {
      if (card.taskTip) {
        tipBox.style.display = 'block';
        tipBox.innerHTML = `📌 <strong>2027 權益備忘（至 ${card.validUntil}）：</strong>${escapeHtml(card.taskTip)}<br><span style="opacity:0.8;">（僅供快速帶入參考，請依你的最新銀行權益微調）</span>`;
      } else {
        tipBox.style.display = 'none';
      }
    }
    showToast(`✨ 已帶入「${card.name}」2027 預設回饋！確認後按儲存即可`);
  }

  function applyFallbackCardTemplate(tplId) {
    const tpl = QUICK_FALLBACK_TEMPLATES.find(t => t.id === tplId);
    if (!tpl) return;
    const typedName = dirSearchQuery || tpl.title;
    closeCardDirectoryModal();
    const isModalOpen = document.getElementById('accountModal')?.classList.contains('open');
    if (!isModalOpen) openAccountModal();

    document.getElementById('accName').value = typedName;
    document.getElementById('accGroup').value = tpl.group;
    document.getElementById('accColor').value = tpl.color;
    document.getElementById('accBaseRate').value = tpl.baseRate;
    document.getElementById('accCashbackRate').value = tpl.bonusRate;
    document.getElementById('accCashbackCap').value = tpl.bonusCap;
    document.getElementById('accRewardUnit').value = tpl.unit;
    document.getElementById('accOfficialUrl').value = '';
    document.getElementById('accTaskTip').value = '';
    setModalBonusCats(tpl.bonusCats);
    toggleCreditFields();
    const tipBox = document.getElementById('accCardTaskTipBox');
    if (tipBox) tipBox.style.display = 'none';
    showToast(`⚡ 已套用「${tpl.title}」速填模板！`);
  }

  function googleSearchMissingCard() {
    const q = encodeURIComponent(`${dirSearchQuery || '台灣信用卡'} 2027 信用卡 回饋 上限`);
    window.open(`https://www.google.com/search?q=${q}`, '_blank', 'noopener,noreferrer');
  }

  function wishMissingCard() {
    const cardName = dirSearchQuery || prompt('請輸入你想許願加入雲端卡庫的銀行與卡片名稱：') || '';
    if (!cardName.trim()) return;
    const customUrl = (window.JUTUN_FEEDBACK_URL || '').trim();
    if (customUrl) {
      window.open(customUrl, '_blank', 'noopener,noreferrer');
      showToast(`📩 已開啟許願管道，請留言「許願新增：${cardName.trim()}」！`);
      return;
    }
    const msg = `🍊 橘豚記帳 v2.6 卡庫許願\n想新增的卡片：${cardName.trim()}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(msg)
        .then(() => showToast(`📋 已複製「${cardName.trim()}」許願文字！貼到 DC 或 IG 給開發者就會補進卡庫`))
        .catch(() => showToast(`歡迎在 DC / IG 留言許願加入「${cardName.trim()}」！`));
    } else {
      showToast(`歡迎在 DC / IG 留言許願加入「${cardName.trim()}」！`);
    }
  }

  global.CardRewards = {
    loadCloudCardDirectory,
    isRewardAccount,
    fmtRewardVal,
    calcCardRewardStats,
    simulateTxRewardForCard,
    renderQaCardRecommendation,
    buildQaCardHintHtml,
    getBestCardIdForExpense,
    setModalBonusCats,
    getModalBonusCats
  };
  global.openCardDirectoryModal = openCardDirectoryModal;
  global.closeCardDirectoryModal = closeCardDirectoryModal;
  global.setCardDirKind = setCardDirKind;
  global.setCardDirBank = setCardDirBank;
  global.onCardDirSearch = onCardDirSearch;
  global.applyCloudCardPreset = applyCloudCardPreset;
  global.applyFallbackCardTemplate = applyFallbackCardTemplate;
  global.googleSearchMissingCard = googleSearchMissingCard;
  global.wishMissingCard = wishMissingCard;
  global.toggleAccBonusCat = toggleAccBonusCat;
  global.reverseCalcCashbackCap = reverseCalcCashbackCap;
  global.searchAccCardBenefitOnline = searchAccCardBenefitOnline;
})(window);
