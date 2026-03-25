import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Film, Tv, TrendingUp, Star, PlayCircle, Search, Menu, ChevronRight, ArrowLeft, Clapperboard, Share2, Mail, Calendar, Clock, LogIn, LogOut, Database, Edit3 } from 'lucide-react';
import { collection, onSnapshot, doc, setDoc, getDoc, query, orderBy, Timestamp } from 'firebase/firestore';
import { signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { db, auth } from './firebase';
import AdminDashboard from './components/AdminDashboard';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// AdSense Placeholder Component
function AdPlaceholder({ format, className = "" }: { format: 'leaderboard' | 'rectangle' | 'skyscraper' | 'in-article', className?: string }) {
  const dimensions = {
    leaderboard: "w-full max-w-[728px] h-[90px]",
    rectangle: "w-full max-w-[300px] h-[250px]",
    skyscraper: "w-full max-w-[300px] h-[600px]",
    'in-article': "w-full h-[120px]"
  };

  return (
    <div className={`bg-gray-100 border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 mx-auto my-4 ${dimensions[format]} ${className}`}>
      <span className="text-[10px] uppercase tracking-widest font-semibold mb-1">Advertisement</span>
      <span className="text-sm">AdSense {format}</span>
    </div>
  );
}

// Extended Mock Database of Articles (Accurate & Genuine Reviews)
const INITIAL_ARTICLES = [
  {
    id: 'dhurandhar-2-review-box-office',
    title: 'Dhurandhar 2 Movie Review & Box Office: Ranveer Singh\'s Mass Entertainer is Unstoppable (Day 6 Updates)',
    category: 'Box Office',
    image: 'https://picsum.photos/seed/dhurandhar2/800/450',
    date: 'March 26, 2026',
    author: 'Rahul Sharma',
    excerpt: 'The box office is on fire! Ranveer Singh\'s Dhurandhar 2 is tearing through records, crossing ₹900 crore globally in under a week. Here is our honest take on the film and the latest numbers.',
    content: `
# Dhurandhar 2 Movie Review & Box Office: Unstoppable at the Ticket Windows

Let's be honest—nobody walks into a *Dhurandhar* movie expecting a nuanced, slow-burn indie drama. You go for the whistles, the gravity-defying action, the punchy dialogues, and the sheer madness. And *Dhurandhar 2: The Revenge* delivers exactly that, in spades.

**Rating:** 4/5 Stars

### The Review: Pure Paisa Vasool
Director Aditya Dhar takes the reins this time, and he clearly understands the assignment. The core revenge plot is straightforward, but it's the execution that keeps you glued to your seat. The pacing is absolutely relentless. Just when you think you have room to breathe, another massive, high-stakes action set-piece drops. 

Ranveer Singh is completely in his element here. He brings a raw, unhinged energy to the screen that elevates even the clunkiest of dialogues. What really works this time around is the antagonist—the villain actually feels like a genuine, menacing threat, making the final showdown incredibly satisfying. 

Is it a flawless film? Not quite. The violence might be a bit too gratuitous for some, and you do feel a slight dip in momentum right after the intermission. But looking at the crowd going berserk in the single screens, those minor flaws hardly matter. It's a pure mass entertainer that demands to be watched on the biggest screen possible.

---

### Box Office: Tearing Up the Record Books

Now, let's talk about the numbers, because they are absolutely bonkers. The film isn't just succeeding; it's rewriting box office history. 

Even on its first Tuesday (Day 6), the film held its ground like a rock, raking in a massive **₹56.55 crore (net)** in India. 

**The Official Day 6 Report Card:**
*   **Total India Net:** ₹575.67 crore
*   **Total India Gross:** ₹687.43 crore
*   **Worldwide Gross:** ₹937.49 crore

**Day-wise India Net Breakdown:**
*   **Previews (Day 0):** ₹43 crore
*   **Day 1:** ₹102.55 crore
*   **Day 2:** ₹80.72 crore
*   **Day 3:** ₹113 crore
*   **Day 4:** ₹114.85 crore
*   **Day 5:** ₹65 crore
*   **Day 6:** ₹56.55 crore

### The Verdict: ALL-TIME BLOCKBUSTER 🔥

*Dhurandhar 2* has officially become the fastest Hindi film to cross the ₹550 crore mark domestically, leaving behind the opening week numbers of giants like *Pathaan*, *Gadar 2*, and *Animal*. With the worldwide gross sitting comfortably at ₹937 crore, it is guaranteed to enter the prestigious ₹1000 crore club by the end of its first week. 

The *Dhurandhar* franchise has now cumulatively crossed ₹2000 crore, cementing its place as one of the biggest IPs in Indian cinema. 
    `
  },
  {
    id: 'stree-2-review-collection',
    title: 'Stree 2 Movie Review & Box Office: The Ultimate Horror-Comedy Blockbuster',
    category: 'Movie Review',
    image: 'https://picsum.photos/seed/stree2/800/450',
    date: 'March 25, 2026',
    author: 'Rahul Sharma',
    excerpt: 'Stree 2 shatters box office records while delivering genuine laughs and scares. Read our accurate review and find out where to stream it.',
    content: `
# Stree 2 Movie Review & Box Office Collection
**Rating:** ⭐⭐⭐⭐ (4/5) | **Genre:** Horror-Comedy | **Language:** Hindi

Amar Kaushik returns to Chanderi, and this time, the stakes are higher. *Stree 2* successfully breaks the "sequel curse" by delivering a film that is arguably as good, if not better, than the 2018 original. 

## The Review: Genuine Laughs, Real Scares
The film introduces a new antagonist, *Sarkata*, a headless entity abducting the progressive women of Chanderi. Rajkummar Rao (Vicky) is in top form, perfectly balancing his character's cowardice with his desperate need to be a hero. Shraddha Kapoor retains her mysterious aura, but the real scene-stealers are Pankaj Tripathi (Rudra) and Abhishek Banerjee (Jana). 

The writing by Niren Bhatt is razor-sharp. The humor is organic, deeply rooted in small-town Indian sensibilities, and the horror elements are surprisingly effective. The cameos (especially Akshay Kumar and Varun Dhawan's Bhediya) expand the Maddock Supernatural Universe brilliantly.

## Where to Watch Stree 2?
- **Current Status:** Streaming Online
- **OTT Platform:** **Amazon Prime Video**

## Box Office Collection
*Stree 2* emerged as an all-time blockbuster, defying all trade expectations:
- **India Net Collection:** ~₹600 Crores
- **Worldwide Gross:** **₹850+ Crores**
It stands as one of the highest-grossing Hindi films of all time, proving that strong content doesn't need a massive budget to succeed.
    `
  },
  {
    id: '12th-fail-review',
    title: '12th Fail Review & Where to Watch: A Masterpiece of Resilience',
    category: 'Movie Review',
    image: 'https://picsum.photos/seed/12thfail/800/450',
    date: 'March 24, 2026',
    author: 'Neha Singh',
    excerpt: 'Vidhu Vinod Chopra\'s 12th Fail is the most inspiring Bollywood film in years. Read our genuine review of Vikrant Massey\'s career-best performance.',
    content: `
# 12th Fail Review
**Rating:** ⭐⭐⭐⭐⭐ (5/5) | **Platform:** Disney+ Hotstar

In an era dominated by larger-than-life action spectacles, Vidhu Vinod Chopra's *12th Fail* strips cinema down to its most powerful element: human resilience. Based on the real-life story of IPS officer Manoj Kumar Sharma, this film is a triumph of honest storytelling.

## What Makes it a Masterpiece
Vikrant Massey delivers a career-defining performance as Manoj. He doesn't just play the character; he embodies the struggles, the hunger, and the relentless determination of millions of Indian students preparing for the UPSC exams in Mukherjee Nagar. 

The film's greatest strength is its authenticity. There is no unnecessary melodrama. The supporting cast, particularly Medha Shankr as Shraddha and Anant V Joshi as Pritam Pandey, add immense emotional weight to the narrative. The climax interview scene will leave you in tears.

## Where to Watch
- **Platform:** **Disney+ Hotstar**
- **Verdict:** If you haven't watched it yet, drop everything and stream it today. It is a genuine modern classic.
    `
  },
  {
    id: 'top-5-horror-movies-ott',
    title: 'Top 5 Spine-Chilling Indian Horror Movies on OTT',
    category: 'Top 10 Lists',
    image: 'https://picsum.photos/seed/horrorindia/800/450',
    date: 'March 23, 2026',
    author: 'Priya Patel',
    excerpt: 'Looking for a genuine scare? Skip the Hollywood cliches and stream these top 5 highly-rated Indian horror movies tonight.',
    content: `
# Top 5 Indian Horror Movies to Stream Tonight
Indian horror has evolved far beyond creaking doors and white sarees. Here are 5 genuinely terrifying, critically acclaimed Indian horror films you can stream right now.

## 1. Tumbbad (2018)
- **Where to Watch:** Amazon Prime Video
- **Why watch it:** A visually stunning masterpiece blending Indian mythology, greed, and pure dread. Hastar will haunt your nightmares.

## 2. Bramayugam (2024)
- **Where to Watch:** SonyLIV
- **Why watch it:** Shot entirely in black-and-white, this Malayalam folk-horror features a terrifying performance by Mammootty. It is a masterclass in atmospheric tension.

## 3. Bulbbul (2020)
- **Where to Watch:** Netflix
- **Why watch it:** A hauntingly beautiful feminist fable set in 19th-century Bengal. The cinematography and background score are mesmerizing.

## 4. Shaitaan (2024)
- **Where to Watch:** Netflix
- **Why watch it:** R Madhavan plays a sinister antagonist who uses black magic to hijack a family's vacation. A gripping psychological thriller.

## 5. Chhorii (2021)
- **Where to Watch:** Amazon Prime Video
- **Why watch it:** Nushrratt Bharuccha stars in this slow-burn horror that tackles the dark reality of female infanticide through a supernatural lens.
    `
  },
  {
    id: 'panchayat-season-3-review',
    title: 'Panchayat Season 3 Review: Phulera Gets Political & Emotional',
    category: 'Web Series',
    image: 'https://picsum.photos/seed/panchayat/800/450',
    date: 'March 22, 2026',
    author: 'Amit Kumar',
    excerpt: 'Panchayat Season 3 shifts gears from pure comedy to intense village politics. Read our accurate review of the hit Amazon Prime series.',
    content: `
# Panchayat Season 3 Review
**Rating:** ⭐⭐⭐⭐ (4/5) | **Platform:** Amazon Prime Video

*Panchayat* has always been the comfort food of Indian OTT. However, Season 3 takes a noticeable tonal shift. The innocence of Phulera is slightly overshadowed by the looming Panchayat elections, bringing out the cutthroat nature of village politics.

## The Review
The rivalry between Pradhan Ji (Raghubir Yadav) and Bhushan (Durgesh Kumar) takes center stage. Jitendra Kumar as Sachiv Ji is excellent as the reluctant referee caught in the crossfire. 

While the comedy is still there (the pigeon sequence is hilarious), this season is surprisingly emotional. Faisal Malik as Prahlad Pandey is the absolute soul of Season 3. Dealing with the grief of losing his son, his quiet, heartbreaking performance elevates the entire series. 

The climax is chaotic and sets up a massive conflict for Season 4. 

**Verdict:** A highly engaging, mature continuation of India's favorite web series.
    `
  },
  {
    id: 'animal-box-office-review',
    title: 'Animal Box Office & Review: Polarizing, Violent, but Unstoppable',
    category: 'Box Office',
    image: 'https://picsum.photos/seed/animalmovie/800/450',
    date: 'March 20, 2026',
    author: 'Rahul Sharma',
    excerpt: 'Sandeep Reddy Vanga\'s Animal broke the box office while dividing the internet. Here is our genuine, unfiltered review.',
    content: `
# Animal Movie Review & Box Office
**Rating:** ⭐⭐⭐ (3/5) | **Genre:** Action Drama | **Language:** Hindi

Sandeep Reddy Vanga's *Animal* is arguably the most polarizing Bollywood film of the decade. It is excessively violent, unapologetically toxic, and over three hours long—yet, it became a cultural phenomenon.

## The Review
From a purely cinematic standpoint, *Animal* is technically brilliant. The background score is phenomenal, and the pre-interval action sequence (the Arjan Vailly fight) is one of the best-choreographed mass scenes in recent history. 

Ranbir Kapoor delivers a ferocious, unhinged performance that anchors the film. Bobby Deol, despite limited screen time, leaves a lasting impact as the mute antagonist, Abrar. However, the film suffers from a bloated second half, deeply problematic character dynamics, and pacing issues. It is a fascinating character study of a deeply flawed man, but it often crosses the line from depicting toxicity to glorifying it.

## Where to Watch
- **Streaming Platform:** **Netflix** (Extended Cut)

## Lifetime Box Office Collection
Despite an 'A' certificate and a 3-hour 21-minute runtime, the box office numbers were historic:
- **India Net Collection:** ₹553 Crores
- **Worldwide Gross:** **₹915+ Crores**
    `
  },
  {
    id: 'farzi-web-series-review',
    title: 'Farzi Review: Shahid Kapoor Shines in Raj & DK\'s Masterpiece',
    category: 'Web Series',
    image: 'https://picsum.photos/seed/farzi/800/450',
    date: 'March 18, 2026',
    author: 'Neha Singh',
    excerpt: 'Raj & DK deliver another brilliant thriller with Farzi. Read our genuine review of this counterfeit currency drama streaming on Prime Video.',
    content: `
# Farzi Web Series Review
**Rating:** ⭐⭐⭐⭐½ (4.5/5) | **Platform:** Amazon Prime Video

Creators Raj & DK (*The Family Man*) prove once again why they are the masters of the Indian long-format thriller. *Farzi* is a fast-paced, darkly comedic, and brilliantly researched dive into the world of counterfeit currency.

## What Works
Shahid Kapoor makes a stellar OTT debut as Sunny, a disillusioned artist who turns to counterfeiting to save his grandfather's printing press. His transition from a struggling middle-class guy to a wealthy, arrogant criminal is seamless. 

However, the show belongs just as much to Vijay Sethupathi, who plays Michael, a task force officer with a dry sense of humor and a chaotic personal life. The cat-and-mouse game between Sunny and Michael is incredibly engaging. Kay Kay Menon as the eccentric kingpin Mansoor Dalal chews the scenery in the best way possible.

The technical details of how fake currency is designed, printed, and distributed are fascinating and add a layer of gripping authenticity to the show.

**Verdict:** A must-watch. It is smart, stylish, and highly binge-able.
    `
  }
];

export default function App() {
  const [articles, setArticles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentArticle, setCurrentArticle] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isCreatingPost, setIsCreatingPost] = useState(false);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    const q = query(collection(db, 'articles'), orderBy('createdAt', 'desc'));
    const unsubscribeDb = onSnapshot(q, (snapshot) => {
      const fetchedArticles = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setArticles(fetchedArticles);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'articles');
      setLoading(false);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeDb();
    };
  }, []);

  // Scroll to top when article changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentArticle]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const handleInitializeDB = async () => {
    if (!user) return;
    try {
      for (let i = 0; i < INITIAL_ARTICLES.length; i++) {
        const article = INITIAL_ARTICLES[i];
        const { id, ...data } = article;
        const docRef = doc(db, 'articles', id);
        const docSnap = await getDoc(docRef);
        
        let createdAt = docSnap.exists() ? docSnap.data().createdAt : Timestamp.fromDate(new Date(Date.now() - i * 100000));
        
        await setDoc(docRef, {
          ...data,
          createdAt
        });
      }
      alert("Database initialized successfully!");
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'articles');
      alert("Failed to initialize database. Check console for details.");
    }
  };

  const activeArticleData = articles.find(a => a.id === currentArticle);

  // Filter articles based on search and category
  const filteredArticles = articles.filter(article => {
    const matchesSearch = article.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          article.excerpt.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory ? article.category === activeCategory : true;
    return matchesSearch && matchesCategory;
  });

  // Get related articles (same category, excluding current)
  const relatedArticles = activeArticleData 
    ? articles.filter(a => a.category === activeArticleData.category && a.id !== activeArticleData.id).slice(0, 2)
    : [];

  const handleCategoryClick = (category: string | null) => {
    setActiveCategory(category);
    setCurrentArticle(null);
    setIsMenuOpen(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] font-sans text-gray-900">
      {/* SEO Optimized Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div 
            className="flex items-center gap-2 text-red-600 cursor-pointer"
            onClick={() => handleCategoryClick(null)}
          >
            <Clapperboard className="w-8 h-8" />
            <span className="text-2xl font-black tracking-tighter hidden sm:block">BingeIndia</span>
          </div>
          
          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-gray-700 uppercase tracking-wide">
            <button 
              onClick={() => handleCategoryClick(null)} 
              className={`transition-colors ${activeCategory === null ? 'text-red-600' : 'hover:text-red-600'}`}
            >
              Home
            </button>
            <button 
              onClick={() => handleCategoryClick('Movie Review')} 
              className={`flex items-center gap-1 transition-colors ${activeCategory === 'Movie Review' ? 'text-red-600' : 'hover:text-red-600'}`}
            >
              <Film className="w-4 h-4"/> Reviews
            </button>
            <button 
              onClick={() => handleCategoryClick('Web Series')} 
              className={`flex items-center gap-1 transition-colors ${activeCategory === 'Web Series' ? 'text-red-600' : 'hover:text-red-600'}`}
            >
              <Tv className="w-4 h-4"/> Web Series
            </button>
            <button 
              onClick={() => handleCategoryClick('Box Office')} 
              className={`flex items-center gap-1 transition-colors ${activeCategory === 'Box Office' ? 'text-red-600' : 'hover:text-red-600'}`}
            >
              <TrendingUp className="w-4 h-4"/> Box Office
            </button>
          </nav>

          <div className="flex items-center gap-4">
            <div className="relative hidden sm:block">
              <input 
                type="text" 
                placeholder="Search movies, shows..." 
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentArticle(null);
                }}
                className="pl-9 pr-4 py-1.5 bg-gray-100 border-transparent rounded-full text-sm focus:border-red-500 focus:bg-white focus:ring-0 transition-all w-48 lg:w-64"
              />
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-2" />
            </div>
            <Menu 
              className="w-6 h-6 text-gray-800 md:hidden cursor-pointer" 
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            />
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden bg-white border-t border-gray-100 px-4 py-4 space-y-4 shadow-lg absolute w-full">
            <input 
              type="text" 
              placeholder="Search movies, shows..." 
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentArticle(null);
              }}
              className="w-full pl-9 pr-4 py-2 bg-gray-100 border-transparent rounded-lg text-sm focus:border-red-500 focus:bg-white focus:ring-0 transition-all"
            />
            <div className="flex flex-col gap-3 font-bold text-gray-700 uppercase tracking-wide text-sm">
              <button onClick={() => handleCategoryClick(null)} className="text-left py-2 border-b border-gray-50">Home</button>
              <button onClick={() => handleCategoryClick('Movie Review')} className="text-left py-2 border-b border-gray-50">Reviews</button>
              <button onClick={() => handleCategoryClick('Web Series')} className="text-left py-2 border-b border-gray-50">Web Series</button>
              <button onClick={() => handleCategoryClick('Box Office')} className="text-left py-2 border-b border-gray-50">Box Office</button>
            </div>
          </div>
        )}
      </header>

      {/* Top Leaderboard Ad (High Visibility) */}
      <div className="w-full py-4 bg-gray-100 border-b border-gray-200">
        <AdPlaceholder format="leaderboard" />
      </div>

      {isCreatingPost ? (
        <main className="max-w-7xl mx-auto px-4 py-8">
          <AdminDashboard onClose={() => setIsCreatingPost(false)} />
        </main>
      ) : (
      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Main Content Column */}
        <div className="lg:col-span-8">
          
          {currentArticle && activeArticleData ? (
            /* ARTICLE VIEW */
            <article className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <button 
                onClick={() => setCurrentArticle(null)}
                className="flex items-center gap-2 text-sm font-semibold text-red-600 p-4 hover:bg-red-50 transition-colors w-full border-b border-gray-100"
              >
                <ArrowLeft className="w-4 h-4" /> Back to {activeCategory || 'Home'}
              </button>
              
              <div className="p-6 md:p-8">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-1 rounded uppercase tracking-wider">
                      {activeArticleData.category}
                    </span>
                    <span className="text-gray-500 text-sm flex items-center gap-1"><Calendar className="w-3 h-3"/> {activeArticleData.date}</span>
                  </div>
                  <button className="text-gray-400 hover:text-red-600 transition-colors" title="Share Article">
                    <Share2 className="w-5 h-5" />
                  </button>
                </div>
                
                <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-6 leading-tight">
                  {activeArticleData.title}
                </h1>
                
                <div className="flex items-center gap-3 mb-8 pb-6 border-b border-gray-100">
                  <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center font-bold text-gray-500">
                    {activeArticleData.author.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">By {activeArticleData.author}</p>
                    <p className="text-xs text-gray-500 flex items-center gap-1"><Clock className="w-3 h-3"/> 4 min read</p>
                  </div>
                </div>

                <img 
                  src={activeArticleData.image} 
                  alt={activeArticleData.title} 
                  className="w-full h-auto md:h-[400px] object-cover rounded-lg mb-8"
                  referrerPolicy="no-referrer"
                />

                {/* In-Article Ad (High CTR) */}
                <AdPlaceholder format="in-article" className="mb-8" />

                <div className="prose prose-lg prose-red max-w-none markdown-body">
                  <ReactMarkdown>{activeArticleData.content}</ReactMarkdown>
                </div>

                {/* Bottom Article Ad */}
                <div className="mt-12 pt-8 border-t border-gray-200">
                  <AdPlaceholder format="rectangle" />
                </div>

                {/* Related Articles Section */}
                {relatedArticles.length > 0 && (
                  <div className="mt-12 pt-8 border-t border-gray-200">
                    <h3 className="text-2xl font-bold text-gray-900 mb-6">Related Articles</h3>
                    <div className="grid sm:grid-cols-2 gap-6">
                      {relatedArticles.map(article => (
                        <div 
                          key={article.id} 
                          className="group cursor-pointer"
                          onClick={() => setCurrentArticle(article.id)}
                        >
                          <div className="h-40 overflow-hidden rounded-lg mb-3">
                            <img src={article.image} alt={article.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" />
                          </div>
                          <h4 className="font-bold text-gray-900 group-hover:text-red-600 transition-colors line-clamp-2">{article.title}</h4>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </article>
          ) : (
            /* HOME / FEED VIEW */
            <div className="space-y-8">
              
              {/* Show Featured Post only on Home without search */}
              {!activeCategory && !searchQuery && filteredArticles.length > 0 && (
                <div 
                  className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden cursor-pointer group"
                  onClick={() => setCurrentArticle(filteredArticles[0].id)}
                >
                  <div className="relative h-[300px] md:h-[400px] overflow-hidden">
                    <img 
                      src={filteredArticles[0].image} 
                      alt={filteredArticles[0].title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-6 md:p-8">
                      <span className="bg-red-600 text-white text-xs font-bold px-3 py-1 rounded uppercase tracking-wider w-max mb-3">
                        Trending Now
                      </span>
                      <h2 className="text-2xl md:text-4xl font-bold text-white mb-2 leading-tight group-hover:text-red-400 transition-colors">
                        {filteredArticles[0].title}
                      </h2>
                      <p className="text-gray-200 line-clamp-2 md:text-lg">
                        {filteredArticles[0].excerpt}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Feed Ad */}
              <AdPlaceholder format="in-article" />

              {/* Category/Search Header */}
              {(activeCategory || searchQuery) && (
                <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
                  <h2 className="text-xl font-bold text-gray-900">
                    {searchQuery ? `Search Results for "${searchQuery}"` : `${activeCategory} Articles`}
                  </h2>
                  <p className="text-sm text-gray-500 mt-1">Found {filteredArticles.length} results</p>
                </div>
              )}

              {/* Grid of Posts */}
              {filteredArticles.length === 0 ? (
                <div className="bg-white p-12 rounded-xl shadow-sm border border-gray-200 text-center">
                  <Search className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-gray-900 mb-2">No articles found</h3>
                  <p className="text-gray-500">Try adjusting your search or category filter.</p>
                  <button 
                    onClick={() => { setSearchQuery(''); setActiveCategory(null); }}
                    className="mt-4 px-4 py-2 bg-red-50 text-red-600 font-semibold rounded-lg hover:bg-red-100 transition-colors"
                  >
                    Clear Filters
                  </button>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Skip the first article in the grid if it's already shown as featured on the home page */}
                  {filteredArticles.slice((!activeCategory && !searchQuery) ? 1 : 0).map((article) => (
                    <div 
                      key={article.id} 
                      className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden cursor-pointer group flex flex-col"
                      onClick={() => setCurrentArticle(article.id)}
                    >
                      <div className="h-48 overflow-hidden relative">
                        <img 
                          src={article.image} 
                          alt={article.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-2 py-1 rounded text-xs font-bold text-gray-900 uppercase tracking-wider">
                          {article.category}
                        </div>
                      </div>
                      <div className="p-5 flex flex-col flex-1">
                        <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-red-600 transition-colors line-clamp-2">
                          {article.title}
                        </h3>
                        <p className="text-gray-600 text-sm line-clamp-2 mb-4 flex-1">
                          {article.excerpt}
                        </p>
                        <div className="flex items-center justify-between text-xs text-gray-500 mt-auto pt-4 border-t border-gray-100">
                          <span className="flex items-center gap-1"><Calendar className="w-3 h-3"/> {article.date}</span>
                          <span className="flex items-center gap-1 font-semibold text-red-600 group-hover:translate-x-1 transition-transform">
                            Read More <ChevronRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar (Crucial for AdSense & SEO Interlinking) */}
        <aside className="lg:col-span-4 space-y-8">
          
          {/* Sidebar Ad 1 */}
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex justify-center">
            <AdPlaceholder format="rectangle" />
          </div>

          {/* Newsletter Widget (Audience Retention) */}
          <div className="bg-red-600 p-6 rounded-xl shadow-sm text-white relative overflow-hidden">
            <div className="absolute -right-4 -top-4 opacity-10">
              <Mail className="w-32 h-32" />
            </div>
            <div className="relative z-10">
              <h3 className="text-xl font-black mb-2">Get the Latest Scoop!</h3>
              <p className="text-red-100 text-sm mb-4">Subscribe to our newsletter for weekly OTT updates, reviews, and box office reports.</p>
              <form className="flex flex-col gap-2" onSubmit={(e) => e.preventDefault()}>
                <input 
                  type="email" 
                  placeholder="Your email address" 
                  className="w-full px-4 py-2 rounded-lg text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                />
                <button className="w-full bg-gray-900 hover:bg-black text-white font-bold py-2 rounded-lg transition-colors text-sm">
                  Subscribe Now
                </button>
              </form>
            </div>
          </div>

          {/* "Where to Watch" Quick Guide Widget (High SEO Value) */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center gap-2 mb-6 border-b border-gray-100 pb-4">
              <PlayCircle className="w-5 h-5 text-red-600" />
              <h3 className="text-lg font-black uppercase tracking-wide">Where to Watch?</h3>
            </div>
            <ul className="space-y-4">
              <li className="flex items-center justify-between group cursor-pointer">
                <div>
                  <p className="font-bold text-gray-900 group-hover:text-red-600 transition-colors">Dhurandhar 2</p>
                  <p className="text-xs text-gray-500">In Theaters (JioCinema later)</p>
                </div>
                <span className="bg-gray-100 text-gray-800 text-xs font-bold px-2 py-1 rounded">Theaters</span>
              </li>
              <li className="flex items-center justify-between group cursor-pointer">
                <div>
                  <p className="font-bold text-gray-900 group-hover:text-red-600 transition-colors">Panchayat S4</p>
                  <p className="text-xs text-gray-500">All Episodes</p>
                </div>
                <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-1 rounded">Prime Video</span>
              </li>
              <li className="flex items-center justify-between group cursor-pointer">
                <div>
                  <p className="font-bold text-gray-900 group-hover:text-red-600 transition-colors">Asur Season 3</p>
                  <p className="text-xs text-gray-500">All Episodes</p>
                </div>
                <span className="bg-pink-100 text-pink-800 text-xs font-bold px-2 py-1 rounded">JioCinema</span>
              </li>
              <li className="flex items-center justify-between group cursor-pointer">
                <div>
                  <p className="font-bold text-gray-900 group-hover:text-red-600 transition-colors">The Night Manager</p>
                  <p className="text-xs text-gray-500">Part 1 & 2</p>
                </div>
                <span className="bg-green-100 text-green-800 text-xs font-bold px-2 py-1 rounded">Hotstar</span>
              </li>
            </ul>
          </div>

          {/* Sidebar Ad 2 (Sticky Skyscraper) */}
          <div className="sticky top-24 bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex justify-center">
            <AdPlaceholder format="skyscraper" />
          </div>

        </aside>
      </main>
      )}

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12 mt-12 border-t-4 border-red-600">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2 text-white mb-4">
              <Clapperboard className="w-6 h-6 text-red-600" />
              <span className="text-xl font-black tracking-tighter">BingeIndia</span>
            </div>
            <p className="text-sm leading-relaxed">Your ultimate destination for Bollywood movie reviews, box office collections, and OTT web series recommendations. Never ask "What should I watch?" again.</p>
          </div>
          <div>
            <h4 className="text-white font-bold mb-4 uppercase tracking-wider text-sm">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              <li><button onClick={() => handleCategoryClick('Movie Review')} className="hover:text-white transition-colors">Bollywood Reviews</button></li>
              <li><button onClick={() => handleCategoryClick('Box Office')} className="hover:text-white transition-colors">Box Office Collections</button></li>
              <li><button onClick={() => handleCategoryClick('Top 10 Lists')} className="hover:text-white transition-colors">Top 10 Lists</button></li>
              <li><button onClick={() => handleCategoryClick('OTT Guides')} className="hover:text-white transition-colors">Where to Watch Guides</button></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-4 uppercase tracking-wider text-sm">Legal & Contact</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Advertise with us</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Contact Editorial Team</a></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 mt-8 pt-8 border-t border-gray-800 text-xs text-center flex flex-col md:flex-row justify-between items-center gap-4">
          <span>&copy; {new Date().getFullYear()} BingeIndia Entertainment. All rights reserved.</span>
          <div className="flex items-center gap-4">
            {user ? (
              <>
                <span className="text-gray-500">Admin: {user.email}</span>
                <button onClick={() => setIsCreatingPost(true)} className="flex items-center gap-1 text-green-500 hover:text-green-400">
                  <Edit3 className="w-4 h-4" /> Create Post
                </button>
                <button onClick={handleInitializeDB} className="flex items-center gap-1 text-yellow-500 hover:text-yellow-400">
                  <Database className="w-4 h-4" /> Sync DB
                </button>
                <button onClick={handleLogout} className="flex items-center gap-1 hover:text-white">
                  <LogOut className="w-4 h-4" /> Logout
                </button>
              </>
            ) : (
              <button onClick={handleLogin} className="flex items-center gap-1 hover:text-white">
                <LogIn className="w-4 h-4" /> Admin Login
              </button>
            )}
            <a href="#" className="hover:text-white">Twitter</a>
            <a href="#" className="hover:text-white">Instagram</a>
            <a href="#" className="hover:text-white">YouTube</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
