-- Stores on Marvberry: a seller's own shop (digital products, a membership, members' area, Zoom sessions).
-- Run once in Supabase → SQL editor. Only the server reads and writes these tables (row level security on, no public policies).

create table if not exists stores (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  intro text,
  logo_url text,
  banner_url text,
  stripe_account_id text,
  booking_url text,
  membership_intro text,
  contact_email text,
  created_at timestamptz not null default now()
);

create table if not exists store_products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  kind text not null check (kind in ('digital', 'membership', 'external')),
  title text not null,
  description text,
  price_cents integer not null default 0,
  image_url text,
  file_path text,
  external_url text,
  stripe_price_id text,
  active boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists store_sessions (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  title text not null,
  starts_at timestamptz,
  zoom_url text,
  details text,
  recording_url text,
  created_at timestamptz not null default now()
);

alter table stores enable row level security;
alter table store_products enable row level security;
alter table store_sessions enable row level security;

-- Digital product files: private, handed out only through short-lived links.
insert into storage.buckets (id, name, public) values ('store-files', 'store-files', false) on conflict (id) do nothing;
-- Store pictures (logo, banner, product photos): public.
insert into storage.buckets (id, name, public) values ('store-images', 'store-images', true) on conflict (id) do nothing;

-- Dorraine Ministry, with what's on her current site. Journals start hidden until they're set up.
with s as (
  insert into stores (slug, name, intro, logo_url, banner_url)
  values (
    'dorraine-ministry',
    'Dorraine Ministry',
    'This store was born from a quiet whisper and a deep well of love. Each journal—whether printed or digital—is inspired by the Holy Spirit and created with you in mind.

For the moments when you need stillness. For the prayers you’re not sure how to speak. For the joy you want to remember forever.

This is more than stationery—it’s a sanctuary.

Let these pages walk with you through every season.',
    'https://dorraineministry.com/cdn/shop/files/Dorraine-Ministry-Logo-web.png',
    '/stores/dorraine-ministry/hero.jpg'
  )
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into store_products (store_id, kind, title, description, price_cents, image_url, active, position) values
  ((select id from s), 'external', 'PRAYER OF FIRE', 'This prayer journal is to help build up your prayer life; to stand in the authority Jesus gave to you. Why is it an effective weapon to pray back the word of GOD? Scripture tells us in Isaiah 55:11 The word that goes out from GOD''s mouth: It will not return to HIM empty, but will accomplish what HE desire and achieve the purpose for which HE sent it. You as a servant of the living God is given the authority to condemn in Judgment every word that rises against you; for this is your inheritance in THE LORD. It is time to rise up and speak!
Morning and Evening scripture are added for support.', 1599, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/IMG_7793_ad89f61a-5cdb-45ef-ae30-d0a6555e9726.jpg', false, 1),
  ((select id from s), 'external', 'Peace & Gratitude Workshop - 7 Weeks Workshop', 'The workshop will help you move from stress and spiritual fatigue to a life rooted in peace, gratitude, and trust in God - one day at a time. 

If you''ve been doing everything "right"... but your heart still feels tired - this is for you.

So many of us love God deeply, yet still live rushed, overwhelmed, and carrying quiet anxiety we never talk about. We pray. We serve. We push through. 

But peace feels distant. 

This Peace & Gratitude Workshop is a sacred pause - a 45-day journey designed to help you return to God''s peace, not just believe in it. 

From February 24-April 9, 2026, we''ll walk together through biblical principles that teach you how to:


Claim peace even when life feels heavy

Walk in peace instead of reacting from stress or fear

Live in gratitude as a daily spiritual practice, not a forced mindset


This is not about doing more.

It''s about learning how to rest in God while still living fully.

What You''ll Experience:


3 weekly group meet-ups at TUESDAY - THURSDAY 4 am est  for encouragement, teaching, and reflection

Scripture-based guidance rooted in God''s truth - not pressure or performance

A Peace & Gratitude Work Journal to help you center your heart daily 

A safe, faith-filled community where you don''t have to pretend you''re "fine"', 8999, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/IMG_7642_1.jpg', false, 2),
  ((select id from s), 'external', 'Life Is Word Bible Study Journal', 'Strengthen your relationship with the Lord through intentional reflection and meditation. As Joshua 1:8 reminds us, meditating on God’s Word day and night leads to prosperity and success. This journal is designed to help you do just that.

Each page offers ample space to write down scripture and reflect on its meaning, encouraging you to meditate deeply on the Word of God. Perfect for Bible study groups or personal devotion, this journal invites you to make room for the Lord and deepen your connection with Him.

The Lord desires to spend time with you—embrace this opportunity to grow closer to Him.', 1599, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/Life-Is-Word-Bible-Study-Journal.jpg', false, 3),
  ((select id from s), 'external', '45 DAYS OF PEACE & GRATITUDE IN CHRIST', 'Important Notice: Scriptures in this journal are sourced from the New King James Version (NKJV) Bible.

This journal is crafted to spark a deeper excitement in your journey to discover God’s Word. Each scripture is provided with intentional gaps—your task is to search for and fill in the missing words before diving into your reflection. Extra pages are included for extended journaling without scriptures, allowing space for even more personal insights. (Be sure to check towards the back of the book.)

Designed to help you see the beauty of God’s thoughts toward His children, this journal invites you to connect more deeply with your Creator and Father.

It will challenge your understanding of scripture, encouraging you to rely on the guidance of the Holy Spirit to receive daily spiritual sustenance. After reflecting, you can write your prayer to the Lord, creating a meaningful moment of connection.

Perfect for:

Group Study
Family Devotionals
Personal Reflection
Bible Study
This journal offers a unique experience, enhancing your spiritual growth with every page you turn', 1599, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/45-DAYS-OF-PEACE-_-GRATITUDE-IN-CHRIST.jpg', false, 4),
  ((select id from s), 'external', 'A Scripture-Filled Journal to Ignite Your Love for God''s Word', 'Important Notice: All scriptures in this journal are taken from the New King James Version (NKJV) Bible.

This is more than just a journal—it’s an interactive journey designed to spark excitement in seeking God’s Word. Each scripture comes with missing words for you to search, discover, and complete before writing your reflection.

- Challenge Yourself – Test how well you know scripture while deepening your understanding.
- Rely on the Holy Spirit – Seek His guidance to receive daily wisdom and spiritual nourishment.
- Reflect & Pray – After each powerful reflection, pour out your heart in prayer.
- Extra Journaling Pages – Found at the back of the book for extended personal insights.

Perfect for:
Group Studies
Family Devotionals
Individual Growth
Bible Study', 1499, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/A-Scripture-Filled-Journal-to-Ignite-Your-Love-for-God_s-Word.jpg', false, 5),
  ((select id from s), 'external', 'The Ultimate Sermon Note-Taking Journal', 'Designed for those who want to dive deeper into each week’s sermon, this journal is the perfect tool to record, reflect, and meditate on God’s Word.

Each weekly two-page spread includes space to:
✔ Write down scriptures that spoke to you
✔ Take notes on key points and teachings
✔ Define keywords & meanings for deeper understanding
✔ Ask questions for further reflection
✔ Capture what resonated and what you’ll hold in your heart
✔ Apply the message to your daily life

More than just a notebook, this journal helps you stay engaged, grow spiritually, and live out the Word each and every week.', 1359, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/The-Ultimate-Sermon-Note-Taking-Journal.jpg', false, 6),
  ((select id from s), 'external', 'A Journal for Your Journey with the Living God', 'Whether you''re just discovering who God is or deepening the relationship you already have with Him, this journal is designed to guide you into a place of recognition, reflection, and connection.

Through scripture, journaling prompts, and the creative act of coloring, you’ll unlock a deeper awareness of who the Lord is to you—bringing out both your faith and your inner child.

The secret place awaits—where stillness meets revelation, and where your heart speaks freely to the One who knows you best.', 2200, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/Journey-with-the-Living-God.png', false, 7),
  ((select id from s), 'external', '"I Am a Prayer Warrior Too" – A Prayer Journal for Little Boys', 'It’s never too early to teach children the power of prayer. I Am a Prayer Warrior Too is a beautifully designed coloring and activity journal that helps little ones build a strong foundation in faith by making prayer a daily habit—morning and night.

With carefully chosen scriptures, this journal encourages children to meditate on God’s Word before bed, learn how to pray for others, and develop a heart of gratitude and trust in God’s love and protection.

Inspired by Proverbs 22:6—"Train up a child in the way he should go, and when he is old, he will not depart from it."—this journal creates a fun and meaningful way for children to grow closer to God and embrace their role as young prayer warriors.', 1200, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/Prayer-Journal-for-Little-Boys.png', false, 8),
  ((select id from s), 'external', '"I Can Pray" – A Confidence-Building Prayer Journal for Little Girls', 'Designed to help young hearts grow in faith, I Can Pray is a fun and interactive way for little girls to build confidence in God, His love, and His protection.

This coloring and activity journal encourages little ones to spend time with their Heavenly Father, helping them develop a personal relationship with Him through prayer. With engaging prompts and illustrations, it gently inspires them to pray in the morning, at night, and throughout their day.

A beautiful way to nurture faith, spark conversations with God, and plant seeds of trust in His endless love.', 1200, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/Prayer-Journal-for-Little-Girls.png', false, 9),
  ((select id from s), 'external', 'A Prayer Journal Designed to Deepen Your Connection with God', 'Crafted to enrich your prayer life, this journal is designed to help you confidently communicate with God—whether you’re searching for the right words or simply longing to draw closer to Him.

Each page is thoughtfully designed with subtle, uplifting words in the background—gentle reminders that God hears you, He sees you, and He will answer. Carefully selected scriptures provide a foundation to guide your prayers, offering inspiration and support as you build a meaningful daily practice.

More than just a journal, this is a beautifully designed space for reflection, spiritual growth, and heartfelt conversations with your Heavenly Father.', 1299, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/Journal-Designed-to-Deepen.png', false, 10),
  ((select id from s), 'external', 'Draw Me Closer - Scripture Illustration Color Journal', 'This isn’t your average journal. It’s a soul-soothing, stress-melting, scripture-deep-diving experience.

Here’s what makes it magic:

Two-in-One Goodness: Each page gives you a scripture verse and a gorgeous illustration to color. Because sometimes, getting still with God looks like grabbing your favorite colored pencils.

Reflect + Pray: Read the verse, let it sink in, and journal your thoughts. Then, turn those reflections into a heartfelt prayer.

Relax + Connect: Coloring isn’t just for fun—it helps you focus, quiet your mind, and actually absorb God’s Word. Before you know it, you’re deep in conversation with Him.

Perfect for:✔ Your quiet time with God✔ Bible study groups✔ Family devotionals✔ Anyone who loves Jesus and a little creative therapy

The whole point? To help you slow down, breathe, and get closer to God—one scripture, one prayer, and one beautifully colored page at a time.', 1799, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/Dorraine-mockup.png', false, 11);

-- Hero photo (safe to run again if the store already exists).
update stores set banner_url = '/stores/dorraine-ministry/hero.jpg' where slug = 'dorraine-ministry';

-- Journal design: the hero lines and a closing quote (safe to run again).
alter table stores add column if not exists hero_title text;
alter table stores add column if not exists hero_subtitle text;
alter table stores add column if not exists quote text;
alter table stores add column if not exists quote_by text;
update stores set
  hero_title = 'Faith, a Way',
  hero_subtitle = 'of Life',
  quote = 'This is not about doing more. It''s about learning how to rest in God while still living fully.',
  quote_by = 'Dorraine'
where slug = 'dorraine-ministry';

-- Layered hero: the garden behind, Dorraine in front, so they move at different depths.
alter table stores add column if not exists hero_front_url text;
update stores set banner_url = '/stores/dorraine-ministry/hero-back.jpg', hero_front_url = '/stores/dorraine-ministry/hero-front.webp' where slug = 'dorraine-ministry';

-- The line under the hero, from Dorraine's design.
alter table stores add column if not exists hero_tagline text;
update stores set hero_tagline = 'Know who you are in Christ—and grow confident in your own walk with God.' where slug = 'dorraine-ministry';

-- Show Dorraine's products in her store (safe to run again).
update store_products set active = true where store_id = (select id from stores where slug = 'dorraine-ministry') and kind <> 'membership';
