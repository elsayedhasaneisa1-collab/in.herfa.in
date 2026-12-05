-- ===========================================================
-- حِرفتي — seed data (run AFTER schema.sql).
-- Creates the OWNER admin@hirfa.eg / hirfa1234 plus plans,
-- craftsmen, demo requests/quotes/bookings and ads.
-- ===========================================================
set session_replication_role = replica;
--
-- PostgreSQL database dump
--

\restrict CAR3aQjguCaEL3l9JEYvv7RsyG4sGr5LwTTLUQtNhUTrBHRFRWgcXG18sFIaQ4e

-- Dumped from database version 15.19 (Debian 15.19-0+deb12u1)
-- Dumped by pg_dump version 15.19 (Debian 15.19-0+deb12u1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: ads; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.ads (id, title, advertiser_name, description, badge, image_url, link_url, cta_label, placement, craft, city, views, clicks, active, sort_order, created_at) FROM stdin;
1	خصم 20% على عدد النجارة والكهرباء الأصلية	شركة النيل للعدد والمعدات	كل مستلزمات الورش والفنيين بضمان الوكيل وتوصيل لحد باب الورشة في كل المحافظات.	إعلان محل أدوات	/images/crafts/craft-5.jpg	/craftsmen?craft=%D9%86%D8%AC%D8%A7%D8%B1%D8%A9	تصفح العروض	home		القاهرة	0	0	t	1	2026-12-05 15:34:21.888544+00
2	دهانات أصلية وألوان كمبيوتر بأقل سعر متر	توكيل ألوان مصر للدهانات	بلاستيك مط ولامع ومعجون أكريليك مع خدمة التوصيل السريع للمشروعات والشقق.	إعلان شركة دهانات	/images/crafts/craft-4.jpg	/craftsmen?craft=%D8%AF%D9%87%D8%A7%D9%86%20%D9%88%D8%AF%D9%8A%D9%83%D9%88%D8%B1	اطلب الكتالوج	directory	دهان وديكور		0	0	t	2	2026-12-05 15:34:21.888544+00
3	توريد خامات السباكة والكهرباء المعتمدة بالضمان	مؤسسة الأمل للتوريدات الهندسية	مواسير حراري، خلاطات إيطالي، وأسلاك معتمدة بأسعار الجملة للعملاء والحرفيين.	شريك تجاري	/images/crafts/craft-3.jpg	/requests	احصل على عرض سعر	marketplace			0	0	t	3	2026-12-05 15:34:21.888544+00
4	خشب زان وأرو ومضغوط بأسعار الجملة للتفصيل	معرض الدلتا للأخشاب	ألواح زان روماني وأرو ومضغوط HMR مع خدمة التقطيع بالمقاس وتوصيل للورش.	مورد خامات معتمد	/images/crafts/craft-5.jpg	/materials	اطلب قائمة الأسعار	materials	نجارة	القاهرة	0	0	t	1	2026-12-05 17:38:07.521743+00
5	مواسير حراري وخلاطات وأسلاك معتمدة بضمان الوكيل	شركة البناء الحديث للتوريدات	توريدات سباكة وكهرباء كاملة للمشروعات والشقق بأسعار الجملة وفواتير رسمية.	شركة توريدات	/images/crafts/craft-2.jpg	/materials	تواصل مع المورد	materials	سباكة		0	0	t	2	2026-12-05 17:38:07.521743+00
\.


--
-- Data for Name: plans; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.plans (id, name, slug, tagline, description, price, period, features, badge, accent, max_photos, max_services, team_seats, analytics, custom_card, priority_support, featured, active, sort_order, category, search_boost, max_videos) FROM stdin;
1	المبتدئ	starter	ابدأ من غير فلوس	كل اللي محتاجه عشان تظهر في الدليل وتستقبل طلبات.	0	month	["ملف حرفي كامل في الدليل", "بطاقة رقمية جاهزة للتحميل", "3 صور من شغلك", "3 خدمات معروضة", "استقبال طلبات العملاء"]	مجاني	#1f6f6b	3	3	0	f	t	f	f	t	1	craftsman	0	2
2	الفضي	silver	الأكثر طلباً	باقة equilibrated للحرفي اللي عايز طلبات أكتر كل أسبوع.	120	month	["كل مميزات المبتدئ", "أولوية في نتائج البحث", "10 صور و10 خدمات", "تصميم بطاقة مخصص بالكامل", "شارة «موثّق»", "إحصائيات المشاهدات"]	الأكثر طلباً	#c8553d	10	10	2	t	t	f	t	t	2	craftsman	15	2
3	الذهبي	gold	لصاحب الورشة	أدوات إدارة كاملة + طاقم عمل + دعم سريع.	280	month	["كل مميزات الفضي", "شارة «محترف معتمد»", "30 صورة و20 خدمة", "5 أعضاء في طاقم العمل", "دعم ذو أولوية", "تحليلات مشاهدات متقدمة", "استرجاع الطلبات"]	اختيار المحترفين	#e0a458	30	20	5	t	t	t	f	t	3	craftsman	30	2
8	الظهور المميز	featured-boost	تصدر نتائج البحث في محافظتك	باقة مخصصة للحرفيين اللي عايزين يظهروا في أول 3 نتائج وفي الصفحة الرئيسية.	420	month	["تثبيت في أول نتائج البحث والتخصص", "ترشيح ذكي تلقائي للعملاء القريبين", "ظهور في قسم أبرز الحرفيين بالرئيسية", "50 صورة وفيديو + 30 خدمة", "شارة «ظهور مميز»"]	أول النتائج	#d99b3f	50	30	5	t	t	t	t	t	4	featured	80	2
4	بلاتيني	platinum	للورش الكبيرة	ظهور في واجهة الموقع + فريق غير محدود + مدير حساب.	750	month	["كل مميزات الذهبي", "ظهور في الصفحة الرئيسية", "بطاقة بعلامة خاصة", "عدد صور وخدمات مفتوح", "طاقم عمل غير محدود", "مدير حساب مخصص", "تقارير شهرية"]	VIP	#17140f	200	80	25	t	t	t	t	t	4	company	60	2
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, name, email, phone, password_hash, role, avatar_url, created_at, status, city, area) FROM stdin;
1	مالك المنصة	admin@hirfa.eg	01001234567	cc9243725b3ceee0b371bf25b5c16568:aa51ff4aa39c97f6c353a1a025f8c55f858c84d16c00b558a7ed6c1eb4e849e851ef32b2927605da102b10846ac5fab03fed863c0543f44c8ab929ce9581412a	admin		2026-12-05 13:01:25.676396+00	active		
2	أمير فتحي	amir-fathy@hirfa.eg	01011223344	8928a9dd44be71c9ceda04ab38ba2434:3e6344264ba4bf97fd3f1de14460a89b913701c91709bdeafacfeb07b95065871741b3651eeb4a027912cf94154be07b24bc92357a4fe8f163a2b599b3c18035	craftsman	/images/avatars/craftsman-3.jpg	2026-12-05 13:01:25.676396+00	active		
3	عم رجب	omar-ragab@hirfa.eg	01099887766	1981154e87d617a4288e6831c0bbf74c:1054df7dcfc515ba2bfb0d935b4863b4d28976ca25ccfef9edbedbaa6cee5d5a9001cc2a449ac4782518c49ecc49feaa93bf2cc8b2fa51f7f969a355e556c22c	craftsman	/images/avatars/craftsman-7.jpg	2026-12-05 13:01:25.676396+00	active		
4	سيد الشاذلي	sayed-shalaby@hirfa.eg	01122334455	5759d4af03abcdb663b1989e24d69ba6:c2d4392d990701ebbccb38f1b60e649df206801077b42d0a22e2c1e2d9ce0149ce05e5a230512aadc1c025ca34ed15f73c393aff7f9ddee0dd7252de85616f82	craftsman	/images/avatars/craftsman-5.jpg	2026-12-05 13:01:25.676396+00	active		
5	محمود سمعان	mahmoud-samean@hirfa.eg	01033445566	a765d8a9ed3d713471cd963f43deaaac:ae13851aff5433bfbc248fd01e370e0b75920481728649383c0e065f11fbc197e59f0cf6c9a484091b47a8672bfdea379d0af7210f62467d487620c5abc69cb1	craftsman	/images/avatars/craftsman-2.jpg	2026-12-05 13:01:25.676396+00	active		
6	فاطمة السيد	fatma-el-sayed@hirfa.eg	01055667788	81e59e4153b75fd2646d87687b281780:924bae78c9117c168376c80c72c5774ad898ecfa3cf168adeb41a15c3e07cb7890cb3c77f87075840bf833d5c7c9133ef195e694380ea25ff8cf8e0ccb17a0c6	craftsman	/images/avatars/craftsman-5.jpg	2026-12-05 13:01:25.676396+00	active		
7	كريم عبد الفتاح	karim-abdelfattah@hirfa.eg	01066778899	17cf6a8eea4f3d43fe92d89682439de2:9d18417865a91d13eaaa5618d212102d3341d4c47a3651e3c2872a9f158d03cc8e0177e7d645dc7cde667156a5e7b1310cceaff63c5d4972c8c69dd724ddb5a4	craftsman	/images/avatars/craftsman-9.jpg	2026-12-05 13:01:25.676396+00	active		
8	وائل نبيل	wael-nabil@hirfa.eg	01077889900	8256f639b62d83e025a2f4a929dea909:b57467454d73ca3033abf9f3a297a8152409cbc3e58c2eb5d26d608864bf3d6ffc4f3955016790e431e720c12ce4c9c165d5a9d55337e2280ad5c1580d9726d2	craftsman	/images/avatars/craftsman-4.jpg	2026-12-05 13:01:25.676396+00	active		
9	إسلام رجب	islam-reggab@hirfa.eg	01088990011	525b458271487f98b3fd6a4eae8c3051:b8c58543f76cd75c324ffed3cbe53df496c0016952212c4b9010ec8132fef311d38baf04966fe1b09a671068c1c68560fa40454d5cbd96f7f944ff03bdcd0292	craftsman	/images/avatars/craftsman-8.jpg	2026-12-05 13:01:25.676396+00	active		
10	أحمد فتحي	ahmed-fathy@hirfa.eg	01099001122	fc545f0dbbbe54f461680fe02567f86f:9eb459f34e3dd64abd13bf0fa6460eec106c8a5b31a54dbe05fd1269c9b3b5eef15d73c5040a0cbb62360d3e1c1a020052af1559618606422b5d32c7b81a10aa	craftsman	/images/avatars/craftsman-2.jpg	2026-12-05 13:01:25.676396+00	active		
11	نهى صادق	noha-sadek@hirfa.eg	01011229988	bacac4e1205cf36c878c03fee40d493f:a3ff68c6b31e0d518ebe3aaf2114a2f29ea51b59c7c5aee21c858f61348ee412f86226760172533921d9031c005301feb62d0b66806cf8e56467c6f14bf1d849	craftsman	/images/avatars/craftsman-10.jpg	2026-12-05 13:01:25.676396+00	active		
12	سارة محمود	sara@hirfa.eg	01022334455	b0809da4e9d7051513b62084b00f2680:1618fd1fcad290e21e84668072ca8bdb172f4bfc158a91351243779635ad628d452207a95dff5f32426fd055de55fe058a512b2140369efca1a138b2126a57cf	customer		2026-12-05 15:34:21.888544+00	active	القاهرة	مدينة نصر
\.


--
-- Data for Name: craftsmen; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.craftsmen (id, user_id, slug, name, craft, city, area, phone, whatsapp, bio, description, years_experience, price_from, plan_id, status, verified, featured, rating_tenths, reviews_count, jobs_done, response_minutes, avatar_url, cover_url, views, featured_order, referred_by_id, created_at, lat, lng, account_type, availability, location_consent, show_on_map, service_radius_km, service_cities, service_areas, holidays) FROM stdin;
6	7	karim-abdelfattah	كريم عبد الفتاح	حدادة ولحام	طنطا	حي السلام	01066778899	01066778899	حدادة ولحام — أبواب، حديد، سلالم، ومظلات.	تصنيع أبواب حديد ومظلات وسلالم ودرابزين بقياس دقيق داخل الورشة.	15	900	3	active	t	f	46	39	141	45	/images/avatars/craftsman-9.jpg	/images/gallery/work-7.jpg	423	0	\N	2026-07-17 13:01:25.997+00	30.7975	31.019399999999997	individual	{"to": "21:00", "days": ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"], "from": "09:00", "note": "", "availableNow": true, "emergency24h": false}	t	t	25	["طنطا"]	["حي السلام"]	[]
10	11	noha-sadek	نهى صادق	تنظيف وصيانة	الجيزة	الشيخ زايد	01011229988	01011229988	تنظيف شامل للمنازل والمكاتب، تعقيم وتعوير.	تنظيف عميق قبل وبعد التسليم، تعقيم بالمبيدات الآمنة، وفرق مخصصة.	6	800	2	active	f	f	43	19	61	90	/images/avatars/craftsman-10.jpg	/images/crafts/craft-10.jpg	183	0	\N	2026-10-05 13:01:26.155+00	30.043100000000003	30.9889	individual	{"to": "21:00", "days": ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"], "from": "09:00", "note": "", "availableNow": true, "emergency24h": false}	t	t	25	["الجيزة"]	["الشيخ زايد"]	[]
8	9	islam-reggab	إسلام رجب	سباكة	الإسكندرية	سموحة	01088990011	01088990011	سباك — كشف تسريبات، تركيب خلاطات، وأعمال صرف صحي.	كشف تسريبات بجهاز بدون كسر، تركيب أدوات صحية، وشبكة صرف.	8	300	3	active	t	f	45	29	88	35	/images/avatars/craftsman-8.jpg	/images/crafts/craft-2.jpg	264	0	\N	2026-09-08 13:01:26.077+00	31.2151	29.948700000000002	individual	{"to": "21:00", "days": ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"], "from": "09:00", "note": "", "availableNow": true, "emergency24h": false}	t	t	25	["الإسكندرية"]	["سموحة"]	[]
3	4	sayed-shalaby	سيد الشاذلي	دهان وديكور	المنصورة	حي الزهور	01122334455	01122334455	دهان وديكور حديث بألوان دافية وخطوط بسيطة.	تشطيب شقق وفلل بألوان هادية، مع تنفيذ ديكور خفيف ومتكامل وتسليم نظيف في الموعد.	9	1200	3	active	t	f	46	33	96	30	/images/avatars/craftsman-5.jpg	/images/gallery/work-4.jpg	288	0	\N	2026-08-31 13:01:25.879+00	31.0489	31.3665	individual	{"to": "21:00", "days": ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"], "from": "09:00", "note": "", "availableNow": true, "emergency24h": false}	t	t	25	["المنصورة"]	["حي الزهور"]	[]
4	5	mahmoud-samean	محمود سمعان	تكييف وصيانة	القاهرة	مدينتي	01033445566	01033445566	فني تكييف وصيانة سبليت، غاز متوفر، تركيب في نفس اليوم.	تركيب وصيانة تكييف سبليت وشباك، غاز R32، تنظيف وفحص. ضمان على الشغل 6 شهور.	7	450	3	active	t	t	49	88	312	15	/images/avatars/craftsman-2.jpg	/images/gallery/work-3.jpg	936	49	\N	2026-01-27 13:01:25.919+00	30.1044	31.585700000000003	individual	{"to": "21:00", "days": ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"], "from": "09:00", "note": "", "availableNow": true, "emergency24h": false}	t	t	25	["القاهرة"]	["مدينتي"]	[]
2	3	omar-ragab	عم رجب	نجارة	القاهرة	المعادي	01099887766	01099887766	نجار وشفط خشب وتركيب بارتيشن بنفسي. تحب الشغل القديم يتظبط؟	شفط خشب، تركيب بارتيشن، وإصلاح الأثاث. خبرة 18 سنة في شغل الديكور الداخلي.	18	1800	3	active	t	t	47	41	158	40	/images/avatars/craftsman-7.jpg	/images/gallery/work-2.jpg	474	47	\N	2026-06-30 13:01:25.837+00	29.9624	31.250700000000002	individual	{"to": "21:00", "days": ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"], "from": "09:00", "note": "", "availableNow": true, "emergency24h": false}	t	t	25	["القاهرة"]	["المعادي"]	[]
7	8	wael-nabil	وائل نبيل	أجهزة منزلية	القاهرة	مدينة نصر	01077889900	01077889900	صيانة غسالات وثلاجات ومكيفات — في بيتك خلال 3 ساعات.	صيانة وتصليح غسالة وثلاجة وسخان في نفس اليوم، مع ضمان 3 شهور.	11	250	2	active	t	f	44	52	240	20	/images/avatars/craftsman-4.jpg	/images/crafts/craft-6.jpg	720	0	\N	2026-04-09 13:01:26.038+00	30.0624	31.3457	individual	{"to": "21:00", "days": ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"], "from": "09:00", "note": "", "availableNow": true, "emergency24h": false}	t	t	25	["القاهرة"]	["مدينة نصر"]	[]
9	10	ahmed-fathy	أحمد فتحي	كهرباء	الجيزة	الهرم	01099001122	01099001122	كهربائي معتمد — تمديدات، إنتركم، ولمبات ذكية.	تمديدات كهرباء، توزيعات، إنتركم، وتحكم ذكي. شهادات أمان مع كل شغل.	13	400	4	active	t	t	48	71	265	20	/images/avatars/craftsman-2.jpg	/images/gallery/work-1.jpg	795	48	\N	2026-03-15 13:01:26.117+00	29.993100000000002	31.1589	individual	{"to": "21:00", "days": ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"], "from": "09:00", "note": "", "availableNow": true, "emergency24h": false}	t	t	25	["الجيزة"]	["الهرم"]	[]
5	6	fatma-el-sayed	فاطمة السيد	خياطة وتفصيل	القاهرة	الزيتونة	01055667788	01055667788	خياطة س ladies عبايات وفساتين، تعديل مقاسات بنفس اليوم.	تفصيل عبايات وفساتين سهرة وتعديل ملابس رجالي. خبرة 9 سنين في التفصيل بالقياس.	9	350	2	active	f	f	45	27	74	60	/images/avatars/craftsman-5.jpg	/images/gallery/work-5.jpg	222	0	\N	2026-09-22 13:01:25.958+00	30.0994	31.300700000000003	individual	{"to": "21:00", "days": ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"], "from": "09:00", "note": "", "availableNow": true, "emergency24h": false}	t	t	25	["القاهرة"]	["الزيتونة"]	[]
1	2	amir-fathy	أمير فتحي	نجارة	القاهرة	مدينة نصر	01011223344	01011223344	نجار أثاث بنفسي، خبرة 12 سنة في تفصيل المطابخ وغرف النوم.	من غير ما أسلّم الرسمة على الأرض، بخشمانة الزان والأوكازو وأعمل تفصيلة على المقاس. تسليم في الموعد المتفق عليه، وتثبيت مجاني لأول أسبوع.	12	4500	4	active	t	t	48	64	210	25	/images/avatars/craftsman-3.jpg	/images/gallery/work-6.jpg	630	48	\N	2026-05-09 13:01:25.784+00	30.0564	31.3307	individual	{"to": "21:00", "days": ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"], "from": "09:00", "note": "", "availableNow": true, "emergency24h": false}	t	t	25	["القاهرة"]	["مدينة نصر"]	[]
\.


--
-- Data for Name: card_designs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.card_designs (id, craftsman_id, template, bg_start, bg_end, accent, text_color, font, icon, pattern, show_phone, show_location, show_rating, tagline, updated_at) FROM stdin;
1	1	night	#101a2e	#1c2c4a	#17140f	#f7f2e8	reem	hammer	dots	t	t	t	نجار أثاث بنفسي، خبرة 12 سنة في تفصيل المطابخ وغرف النوم.	2026-12-05 13:01:25.676396+00
2	2	night	#1b1611	#2e2418	#e0a458	#f7f2e8	reem	hammer	dots	t	t	t	نجار وشفط خشب وتركيب بارتيشن بنفسي. تحب الشغل القديم يتظبط؟	2026-12-05 13:01:25.676396+00
3	3	atelier	#1b1611	#2e2418	#e0a458	#f7f2e8	plex	wrench	dots	t	t	t	دهان وديكور حديث بألوان دافية وخطوط بسيطة.	2026-12-05 13:01:25.676396+00
4	4	night	#1b1611	#2e2418	#e0a458	#f7f2e8	reem	wrench	dots	t	t	t	فني تكييف وصيانة سبليت، غاز متوفر، تركيب في نفس اليوم.	2026-12-05 13:01:25.676396+00
5	5	atelier	#1b1611	#2e2418	#c8553d	#f7f2e8	plex	wrench	dots	t	t	t	خياطة س ladies عبايات وفساتين، تعديل مقاسات بنفس اليوم.	2026-12-05 13:01:25.676396+00
6	6	atelier	#1b1611	#2e2418	#e0a458	#f7f2e8	plex	wrench	dots	t	t	t	حدادة ولحام — أبواب، حديد، سلالم، ومظلات.	2026-12-05 13:01:25.676396+00
7	7	atelier	#1b1611	#2e2418	#c8553d	#f7f2e8	plex	wrench	dots	t	t	t	صيانة غسالات وثلاجات ومكيفات — في بيتك خلال 3 ساعات.	2026-12-05 13:01:25.676396+00
8	8	atelier	#1b1611	#2e2418	#e0a458	#f7f2e8	plex	wrench	dots	t	t	t	سباك — كشف تسريبات، تركيب خلاطات، وأعمال صرف صحي.	2026-12-05 13:01:25.676396+00
9	9	night	#101a2e	#1c2c4a	#17140f	#f7f2e8	reem	plug	dots	t	t	t	كهربائي معتمد — تمديدات، إنتركم، ولمبات ذكية.	2026-12-05 13:01:25.676396+00
10	10	atelier	#1b1611	#2e2418	#c8553d	#f7f2e8	plex	wrench	dots	t	t	t	تنظيف شامل للمنازل والمكاتب، تعقيم وتعوير.	2026-12-05 13:01:25.676396+00
\.


--
-- Data for Name: favorites; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.favorites (id, craftsman_id, visitor_key, created_at, user_id) FROM stdin;
\.


--
-- Data for Name: gallery; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.gallery (id, craftsman_id, url, caption, sort_order, created_at, media_type, thumbnail_url, before_url) FROM stdin;
1	1	/images/gallery/work-6.jpg	من أعمالنا	0	2026-12-05 13:01:25.676396+00	image		
2	1	/images/crafts/craft-5.jpg	تفاصيل الشغل	1	2026-12-05 13:01:25.676396+00	image		
3	1	/images/crafts/craft-7.jpg	تفاصيل الشغل	2	2026-12-05 13:01:25.676396+00	image		
4	2	/images/gallery/work-2.jpg	من أعمالنا	0	2026-12-05 13:01:25.676396+00	image		
5	2	/images/gallery/work-1.jpg	تفاصيل الشغل	1	2026-12-05 13:01:25.676396+00	image		
6	3	/images/gallery/work-4.jpg	من أعمالنا	0	2026-12-05 13:01:25.676396+00	image		
7	3	/images/crafts/craft-4.jpg	تفاصيل الشغل	1	2026-12-05 13:01:25.676396+00	image		
8	4	/images/gallery/work-3.jpg	من أعمالنا	0	2026-12-05 13:01:25.676396+00	image		
9	4	/images/crafts/craft-1.jpg	تفاصيل الشغل	1	2026-12-05 13:01:25.676396+00	image		
10	5	/images/gallery/work-5.jpg	من أعمالنا	0	2026-12-05 13:01:25.676396+00	image		
11	6	/images/gallery/work-7.jpg	من أعمالنا	0	2026-12-05 13:01:25.676396+00	image		
12	6	/images/crafts/craft-8.jpg	تفاصيل الشغل	1	2026-12-05 13:01:25.676396+00	image		
13	7	/images/crafts/craft-6.jpg	من أعمالنا	0	2026-12-05 13:01:25.676396+00	image		
14	8	/images/crafts/craft-2.jpg	من أعمالنا	0	2026-12-05 13:01:25.676396+00	image		
15	9	/images/gallery/work-1.jpg	من أعمالنا	0	2026-12-05 13:01:25.676396+00	image		
16	9	/images/crafts/craft-3.jpg	تفاصيل الشغل	1	2026-12-05 13:01:25.676396+00	image		
17	10	/images/crafts/craft-10.jpg	من أعمالنا	0	2026-12-05 13:01:25.676396+00	image		
\.


--
-- Data for Name: leads; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.leads (id, craftsman_id, name, phone, message, service_id, source, status, handled_by, created_at, customer_user_id, tracking_code, area, preferred_date, attachments, attachments_expire_at) FROM stdin;
\.


--
-- Data for Name: locations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.locations (id, governorate, areas, lat, lng, active, sort_order) FROM stdin;
1	القاهرة	["مدينة نصر", "المعادي", "مصر الجديدة", "مدينتي", "التجمع الخامس", "الزيتون", "شبرا", "حلوان"]	30.0444	31.2357	t	1
2	الجيزة	["الهرم", "فيصل", "الدقي", "المهندسين", "الشيخ زايد", "6 أكتوبر", "حدائق الأهرام"]	30.0131	31.2089	t	2
3	الإسكندرية	["سموحة", "سيدي جابر", "ميامي", "المنتزه", "محرم بك", "العجمي", "لوران"]	31.2001	29.9187	t	3
4	المنصورة	["حي الزهور", "المشاية", "توريل", "حي الجامعة", "طلخا"]	31.0409	31.3785	t	4
5	طنطا	["حي السلام", "شارع البحر", "الاستاد", "سيجر", "قحافة"]	30.7865	31.0004	t	5
6	الزقازيق	["القومية", "فلل الجامعة", "منشية أباظة", "الحسينية"]	30.5877	31.502	t	6
7	بورسعيد	["الشرق", "العرب", "الزهور", "بورفؤاد"]	31.2653	32.3019	t	7
8	السويس	["الأربعين", "فيصل", "السويس", "عتاقة"]	29.9668	32.5498	t	8
9	الإسماعيلية	["الشيخ زايد", "حي السلام", "السلطان حسين", "فايد"]	30.5965	32.2715	t	9
10	أسيوط	["فريال", "حي شرق", "حي غرب", "أسيوط الجديدة"]	27.1783	31.1859	t	10
11	سوهاج	["مدينة ناصر", "الشهيد", "الكوثر", "أخميم"]	26.559	31.6957	t	11
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.notifications (id, user_id, title, body, link, type, is_read, created_at) FROM stdin;
1	12	عرض سعر جديد على طلبك HRF-1042	قدّم أمير فتحي عرض سعر بقيمة 2,400 ج.م لطلب تجديد المطبخ.	/account	quote	f	2026-12-05 15:34:21.888544+00
\.


--
-- Data for Name: service_requests; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.service_requests (id, tracking_code, customer_user_id, customer_name, customer_phone, title, craft, city, area, description, budget_min, budget_max, preferred_date, attachments, status, accepted_quote_id, assigned_craftsman_id, reviewed, created_at, booking_at, is_urgent, is_group, group_count, attachments_expire_at) FROM stdin;
1	HRF-1042	12	سارة محمود	01022334455	تجديد مطبخ خشب وتركيب مفصلات سوفت كلوز	نجارة	القاهرة	مدينة نصر	المطبخ مساحته 4 متر ومحتاج تغيير 6 مفصلات ودهان بابين متقشرين.	1500	3500	هذا الأسبوع	["/images/gallery/work-6.jpg"]	quoted	\N	\N	f	2026-12-05 15:34:21.888544+00		f	f	1	\N
2	HRF-1088	12	سارة محمود	01022334455	صيانة وشحن تكييف سبليت 2.25 حصان	تكييف وصيانة	القاهرة	مدينة نصر	التكييف بيسرب مية والتبريد ضعيف محتاج غسيل وشحن فريون.	400	900	بكرة العصر	["/images/crafts/craft-1.jpg"]	open	\N	\N	f	2026-12-05 15:34:21.888544+00		f	f	1	\N
3	HRF-2001	12	سارة محمود	01022334455	ترميم دولاب خشب وتغيير المفصلات	نجارة	القاهرة	مدينة نصر	دولاب 4 ضلف محتاج تغيير مفصلات وضبط دهان.	800	1500	بكرة الصبح	[]	accepted	3	1	f	2026-12-05 17:38:07.521743+00	2026-12-06 10:00	f	f	1	\N
\.


--
-- Data for Name: quotes; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.quotes (id, request_id, craftsman_id, price, duration, notes, includes_materials, status, created_at) FROM stdin;
1	1	1	2400	يومان عمل	شامل المفصلات الإيطالي السوفت كلوز والدهان وضمان 6 شهور.	t	pending	2026-12-05 15:34:21.888544+00
2	1	2	2100	3 أيام	معاينة مجانية في نفس اليوم والتركيب بالموقع.	f	pending	2026-12-05 15:34:21.888544+00
3	3	1	1100	يوم واحد	شامل المفصلات وضبط الدهان.	t	accepted	2026-12-05 17:38:07.521743+00
\.


--
-- Data for Name: reports; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.reports (id, target_type, target_id, craftsman_id, reporter_user_id, reporter_name, reporter_phone, reason, details, status, admin_note, created_at) FROM stdin;
1	craftsman	10	10	\N	مستخدم زائر	01100998877	رقم تليفون لا يخص صاحب الحرفة	حاولت الاتصال مرتين والخط مغلق طول اليوم، يرجى المراجعة.	open		2026-12-05 15:34:21.888544+00
\.


--
-- Data for Name: reviews; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.reviews (id, craftsman_id, author_name, rating, comment, status, reply, created_at, request_id, verified_job) FROM stdin;
1	1	محمود من المعادي	5	شغل نضيف والالتزام بالموعد مظبوط. خد المطبخ كله منه.	published	شكراً لثقتك، نورتنا وتفضل تفضلنا 🌿	2026-11-25 13:01:25.797+00	\N	f
2	1	نورهان	5	تعامل راقي ورد سريع على واتساب. اتنينجّرت التمانة كمان.	published		2026-11-20 13:01:25.797+00	\N	f
3	2	هالة	5	عم رجب ماشاء الله، شغله أأمن من المصنع.	published	شكراً لثقتك، نورتنا وتفضل تفضلنا 🌿	2026-11-25 13:01:25.841+00	\N	f
4	3	عم أحمد	5	تشطيب نهائي نضيف جداً، والسعر معقول.	published	شكراً لثقتك، نورتنا وتفضل تفضلنا 🌿	2026-11-25 13:01:25.883+00	\N	f
5	4	سارة	5	اتصلت الساعة 11 وجالي الساعة 4 نفس اليوم. شغل محترم.	published	شكراً لثقتك، نورتنا وتفضل تفضلنا 🌿	2026-11-25 13:01:25.922+00	\N	f
6	4	كريم	5	محمود بيفك التكييف قبل ما يركبه ويقولي原因 لو في تسريب. صادق.	published		2026-11-20 13:01:25.922+00	\N	f
7	5	مي	5	حريفة ومهذبة، والتعديلات всегда مظبوطة.	published	شكراً لثقتك، نورتنا وتفضل تفضلنا 🌿	2026-11-25 13:01:25.962+00	\N	f
8	6	طارق	5	حديد متين وشغل محترم، سعره ظبط.	published	شكراً لثقتك، نورتنا وتفضل تفضلنا 🌿	2026-11-25 13:01:26+00	\N	f
9	7	منى	5	وائل جه في نفس اليوم وأنقذ الغسالة.	published	شكراً لثقتك، نورتنا وتفضل تفضلنا 🌿	2026-11-25 13:01:26.042+00	\N	f
10	8	أحمد	5	كشف التسريب في نص ساعة. محترم جداً.	published	شكراً لثقتك، نورتنا وتفضل تفضلنا 🌿	2026-11-25 13:01:26.081+00	\N	f
11	9	عبير	5	أمانة في الشغل وسلامة في الأسلاك.	published	شكراً لثقتك، نورتنا وتفضل تفضلنا 🌿	2026-11-25 13:01:26.121+00	\N	f
12	10	ريهام	4	شغل كويس، بس اتأخرت ساعة عن الموعد.	published	شكراً لثقتك، نورتنا وتفضل تفضلنا 🌿	2026-11-25 13:01:26.157+00	\N	f
\.


--
-- Data for Name: services; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.services (id, craftsman_id, title, description, price, unit, duration, image_url, sort_order, created_at, discount_percent, warranty_months) FROM stdin;
1	1	تفصيل مطبخ كامل	خشب زان وأوكازو مع تركيب إضاءة وأدراج بيست.	32000	للمتر	يحدد بعد المعاينة	/images/gallery/work-6.jpg	0	2026-12-05 13:01:25.676396+00	10	6
12	6	باب حديد مخصص	تصنيع وتركيب باب رئيسي.	8500	للباب	يحدد بعد المعاينة	/images/gallery/work-7.jpg	0	2026-12-05 13:01:25.676396+00	10	6
14	7	صيانة غسالة	فحص وإصلاح المحرك أو لوحة التحكم.	350	للجهاز	يحدد بعد المعاينة	/images/crafts/craft-6.jpg	0	2026-12-05 13:01:25.676396+00	10	6
8	4	تركيب تكييف سبليت	تركيب مع تمديدات وشفط.	2200	للوحدة	يحدد بعد المعاينة	/images/gallery/work-3.jpg	0	2026-12-05 13:01:25.676396+00	10	6
7	3	ديكور جداري	تصميم وتنفيذ بانوهات خشب.	4200	للمتر	خلال يومين	/images/crafts/craft-4.jpg	1	2026-12-05 13:01:25.676396+00	0	6
11	5	تعديل مقاس	تضييق أو توسيع أي قطعة.	120	للقطعة	خلال يومين	/images/gallery/work-5.jpg	1	2026-12-05 13:01:25.676396+00	10	6
20	10	تنظيف شامل	شقة أو فيلا بفريق متخصص.	2200	للكم	يحدد بعد المعاينة	/images/crafts/craft-10.jpg	0	2026-12-05 13:01:25.676396+00	10	6
15	7	صيانة ثلاجة	تسريب غاز أو كومبريسور.	450	للجهاز	خلال يومين	/images/crafts/craft-6.jpg	1	2026-12-05 13:01:25.676396+00	0	6
9	4	صيانة وفحص	تنظيف وغسيل غاز وفحص تسريب.	350	للوحدة	خلال يومين	/images/crafts/craft-1.jpg	1	2026-12-05 13:01:25.676396+00	10	6
17	8	تركيب خلاط	تركيب وإصلاح الخلاطات والمرايا.	350	للقطعة	خلال يومين	/images/crafts/craft-2.jpg	1	2026-12-05 13:01:25.676396+00	0	6
19	9	إنتركم ذكي	تركيب وتحكم من الموبايل.	6500	للنظام	خلال يومين	/images/crafts/craft-3.jpg	1	2026-12-05 13:01:25.676396+00	10	6
2	1	غرفة نوم كاملة	سرير وكومدينو ودولاب بخشب مضغوط عالي الجودة.	18500	للغرفة	خلال يومين	/images/crafts/craft-5.jpg	1	2026-12-05 13:01:25.676396+00	10	6
18	9	تمديدات كهرباء	تمديد شقة كاملة بأمان.	12000	للمتر	يحدد بعد المعاينة	/images/gallery/work-1.jpg	0	2026-12-05 13:01:25.676396+00	0	6
5	2	شفط وتصدير خشب	شفط وتصدير خارج الورشة.	2500	للمتر	خلال يومين	/images/gallery/work-1.jpg	1	2026-12-05 13:01:25.676396+00	10	6
13	6	مظلة حديد	مظلات حدادة مع تظليل.	6200	للمتر	خلال يومين	/images/crafts/craft-8.jpg	1	2026-12-05 13:01:25.676396+00	10	6
4	2	تركيب بارتيشن خشب	قياس وتركيب مع صاج“最ربح”.	7800	للمتر	يحدد بعد المعاينة	/images/gallery/work-2.jpg	0	2026-12-05 13:01:25.676396+00	10	6
3	1	ترميم أثاث قديم	إصلاح الخشب، تغيير القماش، ودهان نهائي.	900	للقطعة	خلال يومين	/images/crafts/craft-7.jpg	2	2026-12-05 13:01:25.676396+00	10	6
6	3	دهان شقة كاملة	دهان داخلي مع معجون وتجهيز.	14500	للمتر	يحدد بعد المعاينة	/images/gallery/work-4.jpg	0	2026-12-05 13:01:25.676396+00	10	6
16	8	كشف تسريبات	كشف بالجهاز بدون كسر البلاط.	600	للموضوع	يحدد بعد المعاينة	/images/crafts/craft-2.jpg	0	2026-12-05 13:01:25.676396+00	10	6
10	5	تفصيل عباية	قماش مع قياس دقيق.	1400	للقطعة	يحدد بعد المعاينة	/images/gallery/work-5.jpg	0	2026-12-05 13:01:25.676396+00	10	6
\.


--
-- Data for Name: sessions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.sessions (id, user_id, expires_at, created_at) FROM stdin;
adminsess0000000000000000000000000000aa	1	2026-12-06 13:01:42.011095+00	2026-12-05 13:01:42.011095+00
craftsess00000000000000000000000000aa	2	2026-12-06 13:01:42.013159+00	2026-12-05 13:01:42.013159+00
adminsess0000000000000000000000000aa	1	2026-12-06 14:46:59.008604+00	2026-12-05 14:46:59.008604+00
\.


--
-- Data for Name: site_settings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.site_settings (key, value) FROM stdin;
site	{"ink": "#17140f", "sand": "#f7f2e8", "email": "hello@hirfa.eg", "phone": "01001234567", "motion": true, "tiktok": "https://tiktok.com", "address": "القاهرة، مصر", "primary": "#c8553d", "tagline": "سوق ودليل الحرفيين في مصر", "facebook": "https://facebook.com", "fontBody": "plex", "siteName": "حِرفتي", "whatsapp": "201001234567", "heroTitle": "لاقي حرفي شاطر؟ لقيناهولك", "instagram": "https://instagram.com", "secondary": "#1f6f6b", "fontDisplay": "reem", "announcement": "دليل الحرفيين الموثّقين في مصر — شوف التقييمات والأعمال قبل ما تختار", "heroSubtitle": "كل أصحاب الحرف الموثّقين في مصر في مكان واحد. ابحث بالتخصص والمحافظة والمنطقة، قارن الأسعار والتقييمات، أو اطلب عرض سعر بضغطة.", "announcementOn": true, "termsUpdatedAt": "2026-01-05", "privacyUpdatedAt": "2026-01-05"}
\.


--
-- Data for Name: specialties; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.specialties (id, name, slug, icon, photo, description, active, sort_order) FROM stdin;
1	نجارة	craft-1	hammer	/images/crafts/craft-5.jpg	أفضل فنيين وحرفيي نجارة الموثّقين في مصر	t	1
2	سباكة	craft-2	drop	/images/crafts/craft-2.jpg	أفضل فنيين وحرفيي سباكة الموثّقين في مصر	t	2
3	كهرباء	craft-3	plug	/images/crafts/craft-3.jpg	أفضل فنيين وحرفيي كهرباء الموثّقين في مصر	t	3
4	تكييف وصيانة	craft-4	snowflake	/images/crafts/craft-1.jpg	أفضل فنيين وحرفيي تكييف وصيانة الموثّقين في مصر	t	4
5	دهان وديكور	craft-5	roller	/images/crafts/craft-4.jpg	أفضل فنيين وحرفيي دهان وديكور الموثّقين في مصر	t	5
6	خياطة وتفصيل	craft-6	scissors	/images/crafts/craft-7.jpg	أفضل فنيين وحرفيي خياطة وتفصيل الموثّقين في مصر	t	6
7	حدادة ولحام	craft-7	anvil	/images/crafts/craft-8.jpg	أفضل فنيين وحرفيي حدادة ولحام الموثّقين في مصر	t	7
8	أجهزة منزلية	craft-8	wrench	/images/crafts/craft-6.jpg	أفضل فنيين وحرفيي أجهزة منزلية الموثّقين في مصر	t	8
9	سيراميك وبلاط	craft-9	tile	/images/crafts/craft-9.jpg	أفضل فنيين وحرفيي سيراميك وبلاط الموثّقين في مصر	t	9
10	تنظيف وصيانة	craft-10	sparkles	/images/crafts/craft-10.jpg	أفضل فنيين وحرفيي تنظيف وصيانة الموثّقين في مصر	t	10
\.


--
-- Data for Name: staff; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.staff (id, owner_id, name, email, phone, role, permissions, status, last_active_at, created_at, user_id) FROM stdin;
1	1	مها عبد الله	maha@hirfa.eg	01000000001	admin	["profile.edit", "card.edit", "services.edit", "leads.view", "leads.manage", "reviews.reply", "reviews.moderate", "team.view", "analytics.view", "craftsmen.manage"]	active	\N	2026-12-05 13:01:25.676396+00	\N
2	1	كريم سامي	karim@hirfa.eg	01000000002	sales	["leads.view", "leads.manage", "reviews.reply", "analytics.view"]	active	\N	2026-12-05 13:01:25.676396+00	\N
3	1	نورا حسن	noura@hirfa.eg	01000000003	editor	["profile.edit", "services.edit", "card.edit", "leads.view"]	active	\N	2026-12-05 13:01:25.676396+00	\N
\.


--
-- Data for Name: subscriptions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.subscriptions (id, craftsman_id, plan_id, status, started_at, ends_at, auto_renew, created_at) FROM stdin;
1	1	4	active	2026-08-07 13:01:25.791+00	2027-08-02 13:01:25.791+00	t	2026-12-05 13:01:25.676396+00
2	2	3	active	2026-08-07 13:01:25.838+00	2027-08-02 13:01:25.838+00	t	2026-12-05 13:01:25.676396+00
3	3	3	active	2026-08-07 13:01:25.881+00	2027-08-02 13:01:25.881+00	t	2026-12-05 13:01:25.676396+00
4	4	3	active	2026-08-07 13:01:25.92+00	2027-08-02 13:01:25.92+00	t	2026-12-05 13:01:25.676396+00
5	5	2	active	2026-08-07 13:01:25.96+00	2027-08-02 13:01:25.96+00	t	2026-12-05 13:01:25.676396+00
6	6	3	active	2026-08-07 13:01:25.998+00	2027-08-02 13:01:25.998+00	t	2026-12-05 13:01:25.676396+00
7	7	2	active	2026-08-07 13:01:26.04+00	2027-08-02 13:01:26.04+00	t	2026-12-05 13:01:25.676396+00
8	8	3	active	2026-08-07 13:01:26.079+00	2027-08-02 13:01:26.079+00	t	2026-12-05 13:01:25.676396+00
9	9	4	active	2026-08-07 13:01:26.119+00	2027-08-02 13:01:26.119+00	t	2026-12-05 13:01:25.676396+00
10	10	2	active	2026-08-07 13:01:26.156+00	2027-08-02 13:01:26.156+00	t	2026-12-05 13:01:25.676396+00
\.


--
-- Data for Name: verification_requests; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.verification_requests (id, craftsman_id, full_name, id_number_last4, document_image, work_image, notes, status, admin_note, created_at, reviewed_at) FROM stdin;
1	5	فاطمة السيد	4821	/images/avatars/craftsman-5.jpg	/images/gallery/work-5.jpg	بطاقة شخصية سارية وصورة من الورشة للتوثيق.	pending		2026-12-05 15:34:21.888544+00	\N
\.


--
-- Name: ads_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.ads_id_seq', 5, true);


--
-- Name: card_designs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.card_designs_id_seq', 10, true);


--
-- Name: craftsmen_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.craftsmen_id_seq', 10, true);


--
-- Name: favorites_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.favorites_id_seq', 1, false);


--
-- Name: gallery_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.gallery_id_seq', 17, true);


--
-- Name: leads_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.leads_id_seq', 1, false);


--
-- Name: locations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.locations_id_seq', 11, true);


--
-- Name: notifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.notifications_id_seq', 1, true);


--
-- Name: plans_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.plans_id_seq', 74, true);


--
-- Name: quotes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.quotes_id_seq', 3, true);


--
-- Name: reports_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.reports_id_seq', 1, true);


--
-- Name: reviews_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.reviews_id_seq', 12, true);


--
-- Name: service_requests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.service_requests_id_seq', 3, true);


--
-- Name: services_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.services_id_seq', 20, true);


--
-- Name: specialties_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.specialties_id_seq', 10, true);


--
-- Name: staff_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.staff_id_seq', 3, true);


--
-- Name: subscriptions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.subscriptions_id_seq', 10, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_id_seq', 12, true);


--
-- Name: verification_requests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.verification_requests_id_seq', 1, true);


--
-- PostgreSQL database dump complete
--

\unrestrict CAR3aQjguCaEL3l9JEYvv7RsyG4sGr5LwTTLUQtNhUTrBHRFRWgcXG18sFIaQ4e

set session_replication_role = default;
