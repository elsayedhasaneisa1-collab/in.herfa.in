-- ===========================================================
-- حِرفتي — Supabase schema (run FIRST in Supabase SQL editor)
-- ===========================================================
--
-- PostgreSQL database dump
--

\restrict HCeSnt8Wced53eYbj0njupWpj3glE3hkhsaG6WOnHMG1j9SApMc5KJvi15utjB9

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

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: ads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ads (
    id integer NOT NULL,
    title text NOT NULL,
    advertiser_name text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    badge text DEFAULT 'إعلان مموّل'::text NOT NULL,
    image_url text DEFAULT ''::text NOT NULL,
    link_url text DEFAULT '#'::text NOT NULL,
    cta_label text DEFAULT 'تصفح العرض'::text NOT NULL,
    placement text DEFAULT 'directory'::text NOT NULL,
    craft text DEFAULT ''::text NOT NULL,
    city text DEFAULT ''::text NOT NULL,
    views integer DEFAULT 0 NOT NULL,
    clicks integer DEFAULT 0 NOT NULL,
    active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: ads_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.ads_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: ads_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.ads_id_seq OWNED BY public.ads.id;


--
-- Name: card_designs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.card_designs (
    id integer NOT NULL,
    craftsman_id integer NOT NULL,
    template text DEFAULT 'atelier'::text NOT NULL,
    bg_start text DEFAULT '#17140f'::text NOT NULL,
    bg_end text DEFAULT '#2b2418'::text NOT NULL,
    accent text DEFAULT '#c8553d'::text NOT NULL,
    text_color text DEFAULT '#f7f2e8'::text NOT NULL,
    font text DEFAULT 'reem'::text NOT NULL,
    icon text DEFAULT 'hammer'::text NOT NULL,
    pattern text DEFAULT 'dots'::text NOT NULL,
    show_phone boolean DEFAULT true NOT NULL,
    show_location boolean DEFAULT true NOT NULL,
    show_rating boolean DEFAULT true NOT NULL,
    tagline text DEFAULT ''::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: card_designs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.card_designs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: card_designs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.card_designs_id_seq OWNED BY public.card_designs.id;


--
-- Name: craftsmen; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.craftsmen (
    id integer NOT NULL,
    user_id integer,
    slug text NOT NULL,
    name text NOT NULL,
    craft text NOT NULL,
    city text NOT NULL,
    area text DEFAULT ''::text NOT NULL,
    phone text DEFAULT ''::text NOT NULL,
    whatsapp text DEFAULT ''::text NOT NULL,
    bio text DEFAULT ''::text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    years_experience integer DEFAULT 1 NOT NULL,
    price_from integer DEFAULT 0 NOT NULL,
    plan_id integer,
    status text DEFAULT 'active'::text NOT NULL,
    verified boolean DEFAULT false NOT NULL,
    featured boolean DEFAULT false NOT NULL,
    rating_tenths integer DEFAULT 0 NOT NULL,
    reviews_count integer DEFAULT 0 NOT NULL,
    jobs_done integer DEFAULT 0 NOT NULL,
    response_minutes integer DEFAULT 60 NOT NULL,
    avatar_url text DEFAULT ''::text NOT NULL,
    cover_url text DEFAULT ''::text NOT NULL,
    views integer DEFAULT 0 NOT NULL,
    featured_order integer DEFAULT 0 NOT NULL,
    referred_by_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    lat double precision DEFAULT 30.0444 NOT NULL,
    lng double precision DEFAULT 31.2357 NOT NULL,
    account_type text DEFAULT 'individual'::text NOT NULL,
    availability jsonb DEFAULT '{"to": "21:00", "days": ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"], "from": "09:00", "note": "", "availableNow": true, "emergency24h": false}'::jsonb NOT NULL,
    location_consent boolean DEFAULT false NOT NULL,
    show_on_map boolean DEFAULT true NOT NULL,
    service_radius_km integer DEFAULT 25 NOT NULL,
    service_cities jsonb DEFAULT '[]'::jsonb NOT NULL,
    service_areas jsonb DEFAULT '[]'::jsonb NOT NULL,
    holidays jsonb DEFAULT '[]'::jsonb NOT NULL
);


--
-- Name: craftsmen_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.craftsmen_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: craftsmen_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.craftsmen_id_seq OWNED BY public.craftsmen.id;


--
-- Name: favorites; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.favorites (
    id integer NOT NULL,
    craftsman_id integer NOT NULL,
    visitor_key text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id integer
);


--
-- Name: favorites_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.favorites_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: favorites_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.favorites_id_seq OWNED BY public.favorites.id;


--
-- Name: gallery; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gallery (
    id integer NOT NULL,
    craftsman_id integer NOT NULL,
    url text NOT NULL,
    caption text DEFAULT ''::text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    media_type text DEFAULT 'image'::text NOT NULL,
    thumbnail_url text DEFAULT ''::text NOT NULL,
    before_url text DEFAULT ''::text NOT NULL
);


--
-- Name: gallery_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.gallery_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: gallery_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.gallery_id_seq OWNED BY public.gallery.id;


--
-- Name: leads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.leads (
    id integer NOT NULL,
    craftsman_id integer NOT NULL,
    name text NOT NULL,
    phone text NOT NULL,
    message text DEFAULT ''::text NOT NULL,
    service_id integer,
    source text DEFAULT 'profile'::text NOT NULL,
    status text DEFAULT 'new'::text NOT NULL,
    handled_by integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    customer_user_id integer,
    tracking_code text DEFAULT ''::text NOT NULL,
    area text DEFAULT ''::text NOT NULL,
    preferred_date text DEFAULT ''::text NOT NULL,
    attachments jsonb DEFAULT '[]'::jsonb NOT NULL,
    attachments_expire_at timestamp with time zone
);


--
-- Name: leads_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.leads_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: leads_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.leads_id_seq OWNED BY public.leads.id;


--
-- Name: locations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.locations (
    id integer NOT NULL,
    governorate text NOT NULL,
    areas jsonb DEFAULT '[]'::jsonb NOT NULL,
    lat double precision DEFAULT 30.0444 NOT NULL,
    lng double precision DEFAULT 31.2357 NOT NULL,
    active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL
);


--
-- Name: locations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.locations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: locations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.locations_id_seq OWNED BY public.locations.id;


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id integer NOT NULL,
    user_id integer NOT NULL,
    title text NOT NULL,
    body text DEFAULT ''::text NOT NULL,
    link text DEFAULT ''::text NOT NULL,
    type text DEFAULT 'system'::text NOT NULL,
    is_read boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.notifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.notifications_id_seq OWNED BY public.notifications.id;


--
-- Name: plans; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.plans (
    id integer NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    tagline text DEFAULT ''::text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    price integer DEFAULT 0 NOT NULL,
    period text DEFAULT 'month'::text NOT NULL,
    features jsonb DEFAULT '[]'::jsonb NOT NULL,
    badge text DEFAULT ''::text NOT NULL,
    accent text DEFAULT '#c8553d'::text NOT NULL,
    max_photos integer DEFAULT 3 NOT NULL,
    max_services integer DEFAULT 3 NOT NULL,
    team_seats integer DEFAULT 0 NOT NULL,
    analytics boolean DEFAULT false NOT NULL,
    custom_card boolean DEFAULT true NOT NULL,
    priority_support boolean DEFAULT false NOT NULL,
    featured boolean DEFAULT false NOT NULL,
    active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    category text DEFAULT 'craftsman'::text NOT NULL,
    search_boost integer DEFAULT 0 NOT NULL,
    max_videos integer DEFAULT 2 NOT NULL
);


--
-- Name: plans_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.plans_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: plans_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.plans_id_seq OWNED BY public.plans.id;


--
-- Name: quotes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.quotes (
    id integer NOT NULL,
    request_id integer NOT NULL,
    craftsman_id integer NOT NULL,
    price integer NOT NULL,
    duration text DEFAULT ''::text NOT NULL,
    notes text DEFAULT ''::text NOT NULL,
    includes_materials boolean DEFAULT false NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: quotes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.quotes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: quotes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.quotes_id_seq OWNED BY public.quotes.id;


--
-- Name: reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reports (
    id integer NOT NULL,
    target_type text DEFAULT 'craftsman'::text NOT NULL,
    target_id integer NOT NULL,
    craftsman_id integer,
    reporter_user_id integer,
    reporter_name text NOT NULL,
    reporter_phone text DEFAULT ''::text NOT NULL,
    reason text NOT NULL,
    details text DEFAULT ''::text NOT NULL,
    status text DEFAULT 'open'::text NOT NULL,
    admin_note text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: reports_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.reports_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: reports_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.reports_id_seq OWNED BY public.reports.id;


--
-- Name: reviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reviews (
    id integer NOT NULL,
    craftsman_id integer NOT NULL,
    author_name text NOT NULL,
    rating integer DEFAULT 5 NOT NULL,
    comment text DEFAULT ''::text NOT NULL,
    status text DEFAULT 'published'::text NOT NULL,
    reply text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    request_id integer,
    verified_job boolean DEFAULT false NOT NULL
);


--
-- Name: reviews_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.reviews_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: reviews_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.reviews_id_seq OWNED BY public.reviews.id;


--
-- Name: service_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.service_requests (
    id integer NOT NULL,
    tracking_code text NOT NULL,
    customer_user_id integer,
    customer_name text NOT NULL,
    customer_phone text NOT NULL,
    title text NOT NULL,
    craft text NOT NULL,
    city text NOT NULL,
    area text DEFAULT ''::text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    budget_min integer DEFAULT 0 NOT NULL,
    budget_max integer DEFAULT 0 NOT NULL,
    preferred_date text DEFAULT ''::text NOT NULL,
    attachments jsonb DEFAULT '[]'::jsonb NOT NULL,
    status text DEFAULT 'open'::text NOT NULL,
    accepted_quote_id integer,
    assigned_craftsman_id integer,
    reviewed boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    booking_at text DEFAULT ''::text NOT NULL,
    is_urgent boolean DEFAULT false NOT NULL,
    is_group boolean DEFAULT false NOT NULL,
    group_count integer DEFAULT 1 NOT NULL,
    attachments_expire_at timestamp with time zone
);


--
-- Name: service_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.service_requests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: service_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.service_requests_id_seq OWNED BY public.service_requests.id;


--
-- Name: services; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.services (
    id integer NOT NULL,
    craftsman_id integer NOT NULL,
    title text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    price integer DEFAULT 0 NOT NULL,
    unit text DEFAULT 'للقطعة'::text NOT NULL,
    duration text DEFAULT ''::text NOT NULL,
    image_url text DEFAULT ''::text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    discount_percent integer DEFAULT 0 NOT NULL,
    warranty_months integer DEFAULT 0 NOT NULL
);


--
-- Name: services_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.services_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: services_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.services_id_seq OWNED BY public.services.id;


--
-- Name: sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sessions (
    id text NOT NULL,
    user_id integer NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: site_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_settings (
    key text NOT NULL,
    value jsonb NOT NULL
);


--
-- Name: specialties; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.specialties (
    id integer NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    icon text DEFAULT 'tools'::text NOT NULL,
    photo text DEFAULT '/images/crafts/craft-1.jpg'::text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL
);


--
-- Name: specialties_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.specialties_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: specialties_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.specialties_id_seq OWNED BY public.specialties.id;


--
-- Name: staff; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.staff (
    id integer NOT NULL,
    owner_id integer NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    phone text DEFAULT ''::text NOT NULL,
    role text DEFAULT 'viewer'::text NOT NULL,
    permissions jsonb DEFAULT '[]'::jsonb NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    last_active_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id integer
);


--
-- Name: staff_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.staff_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: staff_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.staff_id_seq OWNED BY public.staff.id;


--
-- Name: subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscriptions (
    id integer NOT NULL,
    craftsman_id integer NOT NULL,
    plan_id integer NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    ends_at timestamp with time zone,
    auto_renew boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: subscriptions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.subscriptions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: subscriptions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.subscriptions_id_seq OWNED BY public.subscriptions.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    phone text DEFAULT ''::text NOT NULL,
    password_hash text NOT NULL,
    role text DEFAULT 'craftsman'::text NOT NULL,
    avatar_url text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    city text DEFAULT ''::text NOT NULL,
    area text DEFAULT ''::text NOT NULL
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: verification_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.verification_requests (
    id integer NOT NULL,
    craftsman_id integer NOT NULL,
    full_name text NOT NULL,
    id_number_last4 text DEFAULT ''::text NOT NULL,
    document_image text DEFAULT ''::text NOT NULL,
    work_image text DEFAULT ''::text NOT NULL,
    notes text DEFAULT ''::text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    admin_note text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    reviewed_at timestamp with time zone
);


--
-- Name: verification_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.verification_requests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: verification_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.verification_requests_id_seq OWNED BY public.verification_requests.id;


--
-- Name: ads id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ads ALTER COLUMN id SET DEFAULT nextval('public.ads_id_seq'::regclass);


--
-- Name: card_designs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.card_designs ALTER COLUMN id SET DEFAULT nextval('public.card_designs_id_seq'::regclass);


--
-- Name: craftsmen id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.craftsmen ALTER COLUMN id SET DEFAULT nextval('public.craftsmen_id_seq'::regclass);


--
-- Name: favorites id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.favorites ALTER COLUMN id SET DEFAULT nextval('public.favorites_id_seq'::regclass);


--
-- Name: gallery id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gallery ALTER COLUMN id SET DEFAULT nextval('public.gallery_id_seq'::regclass);


--
-- Name: leads id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leads ALTER COLUMN id SET DEFAULT nextval('public.leads_id_seq'::regclass);


--
-- Name: locations id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.locations ALTER COLUMN id SET DEFAULT nextval('public.locations_id_seq'::regclass);


--
-- Name: notifications id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications ALTER COLUMN id SET DEFAULT nextval('public.notifications_id_seq'::regclass);


--
-- Name: plans id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.plans ALTER COLUMN id SET DEFAULT nextval('public.plans_id_seq'::regclass);


--
-- Name: quotes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quotes ALTER COLUMN id SET DEFAULT nextval('public.quotes_id_seq'::regclass);


--
-- Name: reports id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reports ALTER COLUMN id SET DEFAULT nextval('public.reports_id_seq'::regclass);


--
-- Name: reviews id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews ALTER COLUMN id SET DEFAULT nextval('public.reviews_id_seq'::regclass);


--
-- Name: service_requests id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_requests ALTER COLUMN id SET DEFAULT nextval('public.service_requests_id_seq'::regclass);


--
-- Name: services id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services ALTER COLUMN id SET DEFAULT nextval('public.services_id_seq'::regclass);


--
-- Name: specialties id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.specialties ALTER COLUMN id SET DEFAULT nextval('public.specialties_id_seq'::regclass);


--
-- Name: staff id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff ALTER COLUMN id SET DEFAULT nextval('public.staff_id_seq'::regclass);


--
-- Name: subscriptions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions ALTER COLUMN id SET DEFAULT nextval('public.subscriptions_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Name: verification_requests id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_requests ALTER COLUMN id SET DEFAULT nextval('public.verification_requests_id_seq'::regclass);


--
-- Name: ads ads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ads
    ADD CONSTRAINT ads_pkey PRIMARY KEY (id);


--
-- Name: card_designs card_designs_craftsman_id_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.card_designs
    ADD CONSTRAINT card_designs_craftsman_id_unique UNIQUE (craftsman_id);


--
-- Name: card_designs card_designs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.card_designs
    ADD CONSTRAINT card_designs_pkey PRIMARY KEY (id);


--
-- Name: craftsmen craftsmen_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.craftsmen
    ADD CONSTRAINT craftsmen_pkey PRIMARY KEY (id);


--
-- Name: craftsmen craftsmen_slug_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.craftsmen
    ADD CONSTRAINT craftsmen_slug_unique UNIQUE (slug);


--
-- Name: favorites favorites_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.favorites
    ADD CONSTRAINT favorites_pkey PRIMARY KEY (id);


--
-- Name: gallery gallery_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gallery
    ADD CONSTRAINT gallery_pkey PRIMARY KEY (id);


--
-- Name: leads leads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leads
    ADD CONSTRAINT leads_pkey PRIMARY KEY (id);


--
-- Name: locations locations_governorate_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.locations
    ADD CONSTRAINT locations_governorate_unique UNIQUE (governorate);


--
-- Name: locations locations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.locations
    ADD CONSTRAINT locations_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: plans plans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.plans
    ADD CONSTRAINT plans_pkey PRIMARY KEY (id);


--
-- Name: plans plans_slug_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.plans
    ADD CONSTRAINT plans_slug_unique UNIQUE (slug);


--
-- Name: quotes quotes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quotes
    ADD CONSTRAINT quotes_pkey PRIMARY KEY (id);


--
-- Name: reports reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reports
    ADD CONSTRAINT reports_pkey PRIMARY KEY (id);


--
-- Name: reviews reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_pkey PRIMARY KEY (id);


--
-- Name: service_requests service_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_requests
    ADD CONSTRAINT service_requests_pkey PRIMARY KEY (id);


--
-- Name: service_requests service_requests_tracking_code_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_requests
    ADD CONSTRAINT service_requests_tracking_code_unique UNIQUE (tracking_code);


--
-- Name: services services_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT services_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: site_settings site_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_settings
    ADD CONSTRAINT site_settings_pkey PRIMARY KEY (key);


--
-- Name: specialties specialties_name_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.specialties
    ADD CONSTRAINT specialties_name_unique UNIQUE (name);


--
-- Name: specialties specialties_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.specialties
    ADD CONSTRAINT specialties_pkey PRIMARY KEY (id);


--
-- Name: specialties specialties_slug_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.specialties
    ADD CONSTRAINT specialties_slug_unique UNIQUE (slug);


--
-- Name: staff staff_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff
    ADD CONSTRAINT staff_pkey PRIMARY KEY (id);


--
-- Name: subscriptions subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_pkey PRIMARY KEY (id);


--
-- Name: users users_email_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_unique UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: verification_requests verification_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_requests
    ADD CONSTRAINT verification_requests_pkey PRIMARY KEY (id);


--
-- Name: ads_placement_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ads_placement_idx ON public.ads USING btree (placement);


--
-- Name: craftsmen_city_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX craftsmen_city_idx ON public.craftsmen USING btree (city);


--
-- Name: craftsmen_craft_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX craftsmen_craft_idx ON public.craftsmen USING btree (craft);


--
-- Name: craftsmen_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX craftsmen_status_idx ON public.craftsmen USING btree (status);


--
-- Name: fav_unique_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX fav_unique_idx ON public.favorites USING btree (craftsman_id, visitor_key);


--
-- Name: gallery_craftsman_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX gallery_craftsman_idx ON public.gallery USING btree (craftsman_id);


--
-- Name: leads_craftsman_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX leads_craftsman_idx ON public.leads USING btree (craftsman_id);


--
-- Name: notif_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notif_user_idx ON public.notifications USING btree (user_id);


--
-- Name: quotes_craftsman_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX quotes_craftsman_idx ON public.quotes USING btree (craftsman_id);


--
-- Name: quotes_request_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX quotes_request_idx ON public.quotes USING btree (request_id);


--
-- Name: reports_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX reports_status_idx ON public.reports USING btree (status);


--
-- Name: reviews_craftsman_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX reviews_craftsman_idx ON public.reviews USING btree (craftsman_id);


--
-- Name: services_craftsman_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX services_craftsman_idx ON public.services USING btree (craftsman_id);


--
-- Name: sreq_city_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sreq_city_idx ON public.service_requests USING btree (city);


--
-- Name: sreq_craft_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sreq_craft_idx ON public.service_requests USING btree (craft);


--
-- Name: sreq_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sreq_status_idx ON public.service_requests USING btree (status);


--
-- Name: staff_owner_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX staff_owner_idx ON public.staff USING btree (owner_id);


--
-- Name: subs_craftsman_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX subs_craftsman_idx ON public.subscriptions USING btree (craftsman_id);


--
-- Name: verif_craftsman_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX verif_craftsman_idx ON public.verification_requests USING btree (craftsman_id);


--
-- Name: card_designs card_designs_craftsman_id_craftsmen_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.card_designs
    ADD CONSTRAINT card_designs_craftsman_id_craftsmen_id_fk FOREIGN KEY (craftsman_id) REFERENCES public.craftsmen(id) ON DELETE CASCADE;


--
-- Name: craftsmen craftsmen_plan_id_plans_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.craftsmen
    ADD CONSTRAINT craftsmen_plan_id_plans_id_fk FOREIGN KEY (plan_id) REFERENCES public.plans(id) ON DELETE SET NULL;


--
-- Name: craftsmen craftsmen_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.craftsmen
    ADD CONSTRAINT craftsmen_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: favorites favorites_craftsman_id_craftsmen_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.favorites
    ADD CONSTRAINT favorites_craftsman_id_craftsmen_id_fk FOREIGN KEY (craftsman_id) REFERENCES public.craftsmen(id) ON DELETE CASCADE;


--
-- Name: favorites favorites_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.favorites
    ADD CONSTRAINT favorites_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: gallery gallery_craftsman_id_craftsmen_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gallery
    ADD CONSTRAINT gallery_craftsman_id_craftsmen_id_fk FOREIGN KEY (craftsman_id) REFERENCES public.craftsmen(id) ON DELETE CASCADE;


--
-- Name: leads leads_craftsman_id_craftsmen_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leads
    ADD CONSTRAINT leads_craftsman_id_craftsmen_id_fk FOREIGN KEY (craftsman_id) REFERENCES public.craftsmen(id) ON DELETE CASCADE;


--
-- Name: leads leads_customer_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leads
    ADD CONSTRAINT leads_customer_user_id_users_id_fk FOREIGN KEY (customer_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: notifications notifications_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: quotes quotes_craftsman_id_craftsmen_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quotes
    ADD CONSTRAINT quotes_craftsman_id_craftsmen_id_fk FOREIGN KEY (craftsman_id) REFERENCES public.craftsmen(id) ON DELETE CASCADE;


--
-- Name: quotes quotes_request_id_service_requests_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quotes
    ADD CONSTRAINT quotes_request_id_service_requests_id_fk FOREIGN KEY (request_id) REFERENCES public.service_requests(id) ON DELETE CASCADE;


--
-- Name: reports reports_craftsman_id_craftsmen_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reports
    ADD CONSTRAINT reports_craftsman_id_craftsmen_id_fk FOREIGN KEY (craftsman_id) REFERENCES public.craftsmen(id) ON DELETE SET NULL;


--
-- Name: reports reports_reporter_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reports
    ADD CONSTRAINT reports_reporter_user_id_users_id_fk FOREIGN KEY (reporter_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: reviews reviews_craftsman_id_craftsmen_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_craftsman_id_craftsmen_id_fk FOREIGN KEY (craftsman_id) REFERENCES public.craftsmen(id) ON DELETE CASCADE;


--
-- Name: service_requests service_requests_assigned_craftsman_id_craftsmen_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_requests
    ADD CONSTRAINT service_requests_assigned_craftsman_id_craftsmen_id_fk FOREIGN KEY (assigned_craftsman_id) REFERENCES public.craftsmen(id) ON DELETE SET NULL;


--
-- Name: service_requests service_requests_customer_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_requests
    ADD CONSTRAINT service_requests_customer_user_id_users_id_fk FOREIGN KEY (customer_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: services services_craftsman_id_craftsmen_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT services_craftsman_id_craftsmen_id_fk FOREIGN KEY (craftsman_id) REFERENCES public.craftsmen(id) ON DELETE CASCADE;


--
-- Name: sessions sessions_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: staff staff_owner_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff
    ADD CONSTRAINT staff_owner_id_users_id_fk FOREIGN KEY (owner_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: staff staff_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff
    ADD CONSTRAINT staff_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: subscriptions subscriptions_craftsman_id_craftsmen_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_craftsman_id_craftsmen_id_fk FOREIGN KEY (craftsman_id) REFERENCES public.craftsmen(id) ON DELETE CASCADE;


--
-- Name: subscriptions subscriptions_plan_id_plans_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_plan_id_plans_id_fk FOREIGN KEY (plan_id) REFERENCES public.plans(id) ON DELETE CASCADE;


--
-- Name: verification_requests verification_requests_craftsman_id_craftsmen_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_requests
    ADD CONSTRAINT verification_requests_craftsman_id_craftsmen_id_fk FOREIGN KEY (craftsman_id) REFERENCES public.craftsmen(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict HCeSnt8Wced53eYbj0njupWpj3glE3hkhsaG6WOnHMG1j9SApMc5KJvi15utjB9


-- Public media bucket + read policy for Supabase Storage
insert into storage.buckets (id, name, public) values ('hirfa-media','hirfa-media', true) on conflict (id) do nothing;
drop policy if exists "hirfa media public read" on storage.objects;
create policy "hirfa media public read" on storage.objects for select using (bucket_id = 'hirfa-media');
