
import React, { useEffect, useState, useCallback } from 'react';
import { supabase, configured } from './supabase';
import AdminPortal from './AdminPortal';
import {
  Home, Users, MessageCircle, PlaySquare, Bell, Search, Plus,
  Image as ImageIcon, Heart, MessageSquare, Share2, MoreHorizontal,
  Globe, Bookmark, Settings, ShieldCheck, LogOut, Menu, X, Send,
  UserPlus, Camera, Sun, Moon, CheckCircle2, Trash2, Lock,
  UserCircle, RefreshCw, Flag, Edit, Upload
} from 'lucide-react';

const MEDIA_BUCKET = 'youchat-media';

export default function App() {
  return window.location.pathname.replace(/\/$/, '') === '/adminpass'
    ? <AdminPortal />
    : <AppShell />;
}

function AppShell() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState('Home');
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [friends, setFriends] = useState([]);
  const [groups, setGroups] = useState([]);
  const [pages, setPages] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [liked, setLiked] = useState([]);
  const [search, setSearch] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [authMode, setAuthMode] = useState('login');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [dark, setDark] = useState(
    () => localStorage.getItem('youchat-theme') === 'dark'
  );
  const [mobileMenu, setMobileMenu] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showVerify, setShowVerify] = useState(false);
  const [createKind, setCreateKind] = useState('Post');
  const [postText, setPostText] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [entityName, setEntityName] = useState('');
  const [entityDescription, setEntityDescription] = useState('');
  const [profileName, setProfileName] = useState('');
  const [profileUsername, setProfileUsername] = useState('');
  const [profileBio, setProfileBio] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [verifyReason, setVerifyReason] = useState('');
  const [verifyLinks, setVerifyLinks] = useState('');
  const [commentPost, setCommentPost] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState([]);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetMode, setResetMode] = useState(false);

  const user = session?.user;

  const flash = message => {
    setNotice(message);
    window.clearTimeout(window.__youchatToast);
    window.__youchatToast = window.setTimeout(() => setNotice(''), 4500);
  };

  useEffect(() => {
    localStorage.setItem('youchat-theme', dark ? 'dark' : 'light');
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  }, [dark]);

  useEffect(() => {
    if (!configured) return;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((event, newSession) => {
        setSession(newSession);
        if (event === 'PASSWORD_RECOVERY') setResetMode(true);
      });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = useCallback(async () => {
    if (!user || !configured) return;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (error) {
      flash(error.message);
      return;
    }

    setProfile(data);
    setProfileName(data?.full_name || '');
    setProfileUsername(data?.username || '');
    setProfileBio(data?.bio || '');
  }, [user?.id]);

  const loadPosts = useCallback(async () => {
    if (!user || !configured) return;

    const { data, error } = await supabase
      .from('posts')
      .select('*,profiles(id,full_name,username,avatar_url,is_verified)')
      .order('created_at', { ascending: false })
      .limit(60);

    if (error) {
      flash(error.message);
      return;
    }

    const postIds = (data || []).map(post => post.id);

    if (postIds.length) {
      const [likeResult, commentResult] = await Promise.all([
        supabase.from('post_likes')
          .select('post_id,user_id')
          .in('post_id', postIds),
        supabase.from('comments')
          .select('post_id')
          .in('post_id', postIds)
      ]);

      setLiked((likeResult.data || [])
        .filter(item => item.user_id === user.id)
        .map(item => item.post_id));

      const commentCounts = {};
      (commentResult.data || []).forEach(item => {
        commentCounts[item.post_id] = (commentCounts[item.post_id] || 0) + 1;
      });

      setPosts((data || []).map(post => ({
        ...post,
        likes: (likeResult.data || [])
          .filter(item => item.post_id === post.id).length,
        comments: commentCounts[post.id] || 0,
        name: post.profiles?.full_name || 'YouChat member',
        handle: '@' + (post.profiles?.username || 'member'),
        avatar: post.profiles?.avatar_url,
        is_verified: post.profiles?.is_verified
      })));
    } else {
      setPosts(data || []);
    }
  }, [user?.id]);

  const loadStories = useCallback(async () => {
    if (!user || !configured) return;
    const { data } = await supabase
      .from('stories')
      .select('*,profiles(full_name,username,avatar_url)')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false });
    setStories(data || []);
  }, [user?.id]);

  const loadNotifications = useCallback(async () => {
    if (!user || !configured) return;
    const { data } = await supabase
      .from('notifications')
      .select('*,profiles:actor_id(full_name,username,avatar_url)')
      .order('created_at', { ascending: false })
      .limit(50);
    setNotifications(data || []);
  }, [user?.id]);

  const loadGroups = useCallback(async () => {
    if (!user || !configured) return;
    const { data } = await supabase
      .from('groups')
      .select('*')
      .order('created_at', { ascending: false });
    setGroups(data || []);
  }, [user?.id]);

  const loadPages = useCallback(async () => {
    if (!user || !configured) return;
    const { data } = await supabase
      .from('pages')
      .select('*')
      .order('created_at', { ascending: false });
    setPages(data || []);
  }, [user?.id]);

  useEffect(() => {
    if (!user || !configured) return;
    loadProfile();
    loadPosts();
    loadStories();
    loadNotifications();
    loadGroups();
    loadPages();
  }, [
    user?.id, loadProfile, loadPosts, loadStories,
    loadNotifications, loadGroups, loadPages
  ]);

  async function authenticate(event) {
    event.preventDefault();
    if (!configured) {
      flash('Supabase is not configured. Check your Vercel environment variables.');
      return;
    }

    setBusy(true);

    let result;

    if (forgotMode) {
      result = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin
      });
      flash(result.error?.message || 'Password reset link sent. Check your email.');
    } else if (authMode === 'signup') {
      result = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } }
      });
      flash(result.error?.message ||
        'Account created. Check your email to confirm your address.');
    } else if (resetMode) {
      result = await supabase.auth.updateUser({ password });
      flash(result.error?.message || 'Your password has been updated.');
      if (!result.error) setResetMode(false);
    } else {
      result = await supabase.auth.signInWithPassword({ email, password });
      flash(result.error?.message || 'Welcome back!');
    }

    setBusy(false);
  }

  async function signOut() {
    if (configured) await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setPosts([]);
    setLiked([]);
    setTab('Home');
  }

  async function uploadMedia(file, folder) {
    if (!file || !user) return null;

    if (!file.type.startsWith('image/')) {
      throw new Error('Please select an image file.');
    }

    if (file.size > 8 * 1024 * 1024) {
      throw new Error('Images must be smaller than 8 MB.');
    }

    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${user.id}/${folder}/${crypto.randomUUID()}.${extension}`;

    const { error } = await supabase.storage
      .from(MEDIA_BUCKET)
      .upload(path, file, { upsert: false });

    if (error) throw error;

    const { data } = supabase.storage
      .from(MEDIA_BUCKET)
      .getPublicUrl(path);

    return data.publicUrl;
  }

  async function publishPost() {
    if (!user || !configured) return flash('Please sign in first.');
    if (!postText.trim() && !selectedImage) {
      return flash('Write something or select an image.');
    }

    setBusy(true);

    try {
      let imageUrl = null;
      if (selectedImage) {
        imageUrl = await uploadMedia(selectedImage, 'posts');
      }

      const { error } = await supabase.from('posts').insert({
        user_id: user.id,
        body: postText.trim(),
        image_url: imageUrl,
        visibility: 'public'
      });

      if (error) throw error;

      setPostText('');
      setSelectedImage(null);
      setShowCreate(false);
      await loadPosts();
      flash('Your post has been published.');
    } catch (error) {
      flash(error.message || 'Could not publish your post.');
    }

    setBusy(false);
  }

  async function toggleLike(post) {
    if (!user) return;

    const alreadyLiked = liked.includes(post.id);

    if (alreadyLiked) {
      const { error } = await supabase.from('post_likes')
        .delete()
        .eq('post_id', post.id)
        .eq('user_id', user.id);

      if (error) return flash(error.message);
      setLiked(old => old.filter(id => id !== post.id));
    } else {
      const { error } = await supabase.from('post_likes')
        .insert({ post_id: post.id, user_id: user.id });

      if (error) return flash(error.message);
      setLiked(old => [...old, post.id]);
    }

    setPosts(old => old.map(item => item.id === post.id
      ? { ...item, likes: Math.max(0, (item.likes || 0) + (alreadyLiked ? -1 : 1)) }
      : item));
  }

  async function openComments(post) {
    setCommentPost(post);
    setCommentText('');

    const { data, error } = await supabase
      .from('comments')
      .select('*,profiles(full_name,username,avatar_url)')
      .eq('post_id', post.id)
      .order('created_at', { ascending: true });

    if (error) return flash(error.message);
    setComments(data || []);
  }

  async function addComment(event) {
    event.preventDefault();
    if (!commentText.trim() || !commentPost || !user) return;

    const { error } = await supabase.from('comments').insert({
      post_id: commentPost.id,
      user_id: user.id,
      body: commentText.trim()
    });

    if (error) return flash(error.message);

    setCommentText('');
    await openComments(commentPost);
    await loadPosts();
  }

  async function deletePost(post) {
    if (!window.confirm('Delete this post?')) return;

    const { error } = await supabase.from('posts')
      .delete()
      .eq('id', post.id)
      .eq('user_id', user.id);

    if (error) return flash(error.message);

    setPosts(old => old.filter(item => item.id !== post.id));
    flash('Post deleted.');
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (!user) return;

    setBusy(true);

    try {
      let avatarUrl = profile?.avatar_url || null;
      let coverUrl = profile?.cover_url || null;

      if (avatarFile) avatarUrl = await uploadMedia(avatarFile, 'avatars');
      if (coverFile) coverUrl = await uploadMedia(coverFile, 'covers');

      const { error } = await supabase.from('profiles').update({
        full_name: profileName.trim(),
        username: profileUsername.trim().toLowerCase().replace(/^@/, ''),
        bio: profileBio.trim(),
        avatar_url: avatarUrl,
        cover_url: coverUrl
      }).eq('id', user.id);

      if (error) throw error;

      await loadProfile();
      setShowProfile(false);
      setAvatarFile(null);
      setCoverFile(null);
      flash('Your profile has been updated.');
    } catch (error) {
      flash(error.message || 'Could not update your profile.');
    }

    setBusy(false);
  }

  async function createStory() {
    if (!user) return;

    setBusy(true);

    try {
      let mediaUrl = null;
      if (selectedImage) mediaUrl = await uploadMedia(selectedImage, 'stories');

      if (!postText.trim() && !mediaUrl) {
        flash('Add text or an image to your story.');
        setBusy(false);
        return;
      }

      const { error } = await supabase.from('stories').insert({
        user_id: user.id,
        body: postText.trim(),
        media_url: mediaUrl,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      });

      if (error) throw error;

      setPostText('');
      setSelectedImage(null);
      setShowCreate(false);
      await loadStories();
      flash('Your story has been shared.');
    } catch (error) {
      flash(error.message);
    }

    setBusy(false);
  }

  async function createEntity() {
    if (!entityName.trim() || !user) return;

    const table = createKind === 'Group' ? 'groups' : 'pages';

    const { error } = await supabase.from(table).insert({
      owner_id: user.id,
      name: entityName.trim(),
      description: entityDescription.trim()
    });

    if (error) return flash(error.message);

    setEntityName('');
    setEntityDescription('');
    setShowCreate(false);

    if (createKind === 'Group') await loadGroups();
    else await loadPages();

    flash(`${createKind} created successfully.`);
  }

  async function joinGroup(group) {
    const { error } = await supabase.from('group_members').insert({
      group_id: group.id,
      user_id: user.id
    });

    if (error && !error.message.includes('duplicate')) return flash(error.message);
    flash('You joined the group.');
  }

  async function followPage(page) {
    const { error } = await supabase.from('page_followers').insert({
      page_id: page.id,
      user_id: user.id
    });

    if (error && !error.message.includes('duplicate')) return flash(error.message);
    flash('You are now following this page.');
  }

  async function sendFriendRequest(memberId) {
    if (!memberId || memberId === user.id) return;

    const { error } = await supabase.from('friendships').insert({
      requester_id: user.id,
      addressee_id: memberId,
      status: 'pending'
    });

    if (error) return flash(error.message);
    flash('Friend request sent.');
  }

  async function loadFriends() {
    const { data, error } = await supabase
      .from('friendships')
      .select('*,requester:requester_id(id,full_name,username,avatar_url),addressee:addressee_id(id,full_name,username,avatar_url)')
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

    if (error) return flash(error.message);
    setFriends(data || []);
  }

  async function respondFriend(item, status) {
    const { error } = await supabase.from('friendships')
      .update({ status })
      .eq('id', item.id);

    if (error) return flash(error.message);
    await loadFriends();
    flash(status === 'accepted' ? 'Friend request accepted.' : 'Request declined.');
  }

  async function markNotificationRead(item) {
    const { error } = await supabase.from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', item.id);

    if (error) return flash(error.message);
    await loadNotifications();
  }

  async function submitVerification() {
    if (!verifyReason.trim()) return;

    const { error } = await supabase.from('verification_requests').insert({
      user_id: user.id,
      reason: verifyReason.trim(),
      links: verifyLinks.trim(),
      status: 'pending'
    });

    if (error) return flash(error.message);

    setShowVerify(false);
    setVerifyReason('');
    setVerifyLinks('');
    flash('Your verification request was submitted.');
  }

  async function reportPost(post) {
    const reason = window.prompt('Why are you reporting this post?');
    if (!reason?.trim()) return;

    const { error } = await supabase.from('reports').insert({
      reporter_id: user.id,
      target_type: 'post',
      target_id: post.id,
      reason: reason.trim()
    });

    if (error) return flash(error.message);
    flash('Your report has been submitted for review.');
  }

  const nav = [
    ['Home', Home],
    ['Friends', Users],
    ['Messages', MessageCircle],
    ['Stories', PlaySquare],
    ['Groups', Users],
    ['Pages', Globe],
    ['Notifications', Bell],
    ['Saved', Bookmark]
  ];

  const unread = notifications.filter(item => !item.read_at).length;

  if (!session) {
    return (
      <div className={dark ? 'app dark' : 'app'}>
        <div className="auth-screen">
          <div className="auth-brand">
            <div className="brand-mark">y</div>
            <div><b>YouChat</b><span>Connect. Share. Belong.</span></div>
          </div>

          <div className="auth-card">
            <div className="auth-art">
              <div className="bubble b1">💬</div>
              <div className="bubble b2">💜</div>
              <div className="bubble b3">✨</div>
              <h1>Your people.<br /><em>Your world.</em></h1>
              <p>Share moments, find your community and stay close to people who matter.</p>
              <div className="auth-people">
                <div className="mini-avatars"><i>M</i><i>A</i><i>D</i><i>J</i></div>
                <small>Join the conversation</small>
              </div>
            </div>

            <div className="auth-form">
              <div className="form-top">
                <span className="eyebrow">WELCOME TO YOUCHAT</span>
                <h2>{resetMode ? 'Choose a new password' : forgotMode ? 'Reset password' : authMode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
                <p>{forgotMode ? 'We will email you a password reset link.' : 'Connect with your community.'}</p>
              </div>

              <form onSubmit={authenticate}>
                {!forgotMode && !resetMode && authMode === 'signup' &&
                  <label>Full name
                    <input value={fullName} onChange={e => setFullName(e.target.value)} required placeholder="Your name" />
                  </label>
                }

                {!resetMode &&
                  <label>Email address
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" />
                  </label>
                }

                {!forgotMode &&
                  <label>{resetMode ? 'New password' : 'Password'}
                    <input type="password" value={password} onChange={e => setPassword(e.target.value)} minLength="6" required placeholder="At least 6 characters" />
                  </label>
                }

                <button className="primary wide" disabled={busy}>
                  {busy ? 'Please wait…' : forgotMode ? 'Send reset link' : resetMode ? 'Update password' : authMode === 'login' ? 'Sign in' : 'Create account'}
                </button>
              </form>

              {forgotMode &&
                <div className="switch-auth">
                  <button onClick={() => setForgotMode(false)}>Back to sign in</button>
                </div>
              }

              {!forgotMode && !resetMode &&
                <>
                  {authMode === 'login' &&
                    <div className="switch-auth">
                      <button onClick={() => setForgotMode(true)}>Forgot password?</button>
                    </div>
                  }
                  <div className="switch-auth">
                    {authMode === 'login' ? "Don't have an account?" : 'Already have an account?'}
                    <button onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}>
                      {authMode === 'login' ? 'Sign up' : 'Sign in'}
                    </button>
                  </div>
                </>
              }

              <div className="terms">By continuing, you agree to our Terms and Privacy Policy.</div>
            </div>
          </div>

          <div className="auth-tools">
            <button className="outline" onClick={() => setDark(!dark)}>
              {dark ? <Sun size={15} /> : <Moon size={15} />}
              {dark ? 'Light theme' : 'Dark theme'}
            </button>
            <InstallAppButton />
          </div>
          <footer>© 2026 YouChat · Made for meaningful connections</footer>
        </div>

        {notice && <Toast message={notice} close={() => setNotice('')} />}
      </div>
    );
  }

  return (
    <div className={dark ? 'app dark' : 'app'}>
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">y</div><span>YouChat</span>
        </div>

        <div className="searchbox">
          <Search size={17} />
          <input placeholder="Search posts" value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        <div className="top-actions">
          <button className="icon-btn mobile-only" onClick={() => setMobileMenu(!mobileMenu)}><Menu /></button>
          <button className="icon-btn" onClick={() => setDark(!dark)}>{dark ? <Sun /> : <Moon />}</button>
          <button className="icon-btn" onClick={() => { setTab('Notifications'); loadNotifications(); }}>
            <Bell />{unread > 0 && <i className="dot" />}
          </button>
          <InstallAppButton />
          <button className="profile-chip" onClick={() => setShowProfile(true)}>
            <Avatar profile={profile} />
            <span>{profile?.full_name || 'My profile'}</span>
          </button>
        </div>
      </header>

      <div className="layout">
        <aside className={mobileMenu ? 'sidebar open' : 'sidebar'}>
          <div className="side-profile">
            <Avatar profile={profile} big />
            <div>
              <b>{profile?.full_name || user.email.split('@')[0]}</b>
              <span>@{profile?.username || 'member'}</span>
            </div>
            <button className="more-btn" onClick={signOut}><LogOut size={17} /></button>
          </div>

          <div className="side-label">MENU</div>

          {nav.map(([name, Icon]) =>
            <button key={name}
              className={'nav-item ' + (tab === name ? 'active' : '')}
              onClick={() => {
                setTab(name);
                setMobileMenu(false);
                if (name === 'Friends') loadFriends();
                if (name === 'Notifications') loadNotifications();
              }}>
              <Icon size={19} /><span>{name}</span>
              {name === 'Notifications' && unread > 0 && <i className="nav-count">{unread}</i>}
            </button>
          )}

          <div className="side-label space">YOUR SPACE</div>
          <button className="nav-item" onClick={() => setShowVerify(true)}>
            <ShieldCheck size={19} /><span>Get verified</span>
          </button>
          <button className="nav-item" onClick={() => setShowProfile(true)}>
            <UserCircle size={19} /><span>Edit profile</span>
          </button>
          <button className="nav-item" onClick={() => setTab('Settings')}>
            <Settings size={19} /><span>Settings</span>
          </button>

          {profile?.role === 'admin' &&
            <a className="nav-item admin-nav-link" href="/adminpass">
              <ShieldCheck size={19} /><span>Admin dashboard</span>
            </a>
          }

          <div className="side-promo">
            <div className="promo-icon">✦</div>
            <b>Make your voice heard.</b>
            <p>Share what matters and find your people.</p>
            <button onClick={() => { setCreateKind('Post'); setShowCreate(true); }}>
              Create a post <Plus size={14} />
            </button>
          </div>

          <div className="side-bottom">
            <button onClick={signOut}><LogOut size={16} /> Sign out</button>
            <small>© 2026 YouChat</small>
          </div>
        </aside>

        <main className="main">
          <div className="main-heading">
            <div>
              <span className="eyebrow">YOUCHAT COMMUNITY</span>
              <h1>{tab === 'Home' ? 'Your feed' : tab}</h1>
            </div>
            {tab === 'Home' &&
              <button className="primary" onClick={() => { setCreateKind('Post'); setShowCreate(true); }}>
                <Plus size={17} /> Create post
              </button>
            }
          </div>

          {tab === 'Home' &&
            <>
              <section className="stories-panel">
                <div className="section-head">
                  <div><h3>Stories</h3><p>Little moments from your people</p></div>
                  <button className="text-btn" onClick={() => setTab('Stories')}>See all →</button>
                </div>
                <div className="stories-row">
                  <button className="story add-story" onClick={() => { setCreateKind('Story'); setShowCreate(true); }}>
                    <div className="story-ring add"><Plus /></div>
                    <b>Your story</b><small>Share a moment</small>
                  </button>
                  {stories.map(story =>
                    <button className="story" key={story.id} onClick={() => flash(story.body || 'Story')}>
                      <div className="story-ring">
                        <Avatar profile={story.profiles} />
                      </div>
                      <b>{story.profiles?.full_name || 'Member'}</b>
                      <small>{new Date(story.created_at).toLocaleDateString()}</small>
                    </button>
                  )}
                </div>
              </section>

              <section className="composer">
                <Avatar profile={profile} />
                <button className="composer-input" onClick={() => { setCreateKind('Post'); setShowCreate(true); }}>
                  What's on your mind, {profile?.full_name?.split(' ')[0] || 'there'}?
                </button>
                <button className="composer-photo" onClick={() => { setCreateKind('Post'); setShowCreate(true); }}>
                  <ImageIcon size={19} /><span>Photo</span>
                </button>
              </section>

              <div className="feed-label">
                <h3>Latest posts</h3>
                <button className="filter-btn"><Globe size={14} /> Public feed</button>
              </div>

              <div className="feed">
                {posts.filter(post =>
                  (post.body || '').toLowerCase().includes(search.toLowerCase()) ||
                  (post.profiles?.full_name || '').toLowerCase().includes(search.toLowerCase())
                ).map(post =>
                  <article className="post" key={post.id}>
                    <div className="post-head">
                      <Avatar profile={post.profiles} />
                      <div className="post-author">
                        <b>
                          {post.profiles?.full_name || 'YouChat member'}
                          {post.profiles?.is_verified && <ShieldCheck className="verified" size={15} />}
                        </b>
                        <span>@{post.profiles?.username || 'member'} · {new Date(post.created_at).toLocaleString()}</span>
                      </div>
                      <div className="post-menu">
                        <button className="more-btn" onClick={() => post.user_id === user.id ? deletePost(post) : reportPost(post)}>
                          <MoreHorizontal />
                        </button>
                      </div>
                    </div>

                    {post.body && <p className="post-text">{post.body}</p>}
                    {post.image_url && <img className="post-image" src={post.image_url} alt="Post" />}

                    <div className="post-stats">
                      <span>{post.likes || 0} likes</span>
                      <span>{post.comments || 0} comments</span>
                    </div>

                    <div className="post-actions">
                      <button className={liked.includes(post.id) ? 'liked' : ''} onClick={() => toggleLike(post)}>
                        <Heart size={18} /><span>Like</span>
                      </button>
                      <button onClick={() => openComments(post)}>
                        <MessageSquare size={18} /><span>Comment</span>
                      </button>
                      <button onClick={() => {
                        if (navigator.share) navigator.share({ title: 'YouChat post', text: post.body, url: window.location.href });
                        else flash('Sharing is not supported by this browser.');
                      }}>
                        <Share2 size={18} /><span>Share</span>
                      </button>
                    </div>
                  </article>
                )}
                {!posts.length &&
                  <Panel title="Welcome to YouChat" desc="Your feed is ready for its first post.">
                    <div className="empty-illustration">💜</div>
                    <button className="primary" onClick={() => { setCreateKind('Post'); setShowCreate(true); }}>Create your first post</button>
                  </Panel>
                }
              </div>
            </>
          }

          {tab === 'Friends' &&
            <Panel title="Friends and requests" desc="Manage your YouChat connections.">
              <div className="entity-list">
                {friends.map(item => {
                  const incoming = item.addressee_id === user.id;
                  const member = incoming ? item.requester : item.addressee;
                  return (
                    <div className="entity-row" key={item.id}>
                      <div className="avatar">{(member?.full_name || 'U')[0]}</div>
                      <div><b>{member?.full_name || 'Member'}</b><span>@{member?.username} · {item.status}</span></div>
                      {incoming && item.status === 'pending' &&
                        <>
                          <button className="outline" onClick={() => respondFriend(item, 'accepted')}>Accept</button>
                          <button className="outline" onClick={() => respondFriend(item, 'declined')}>Decline</button>
                        </>
                      }
                    </div>
                  );
                })}
                {!friends.length && <p>No friend requests or connections yet.</p>}
              </div>
            </Panel>
          }

          {tab === 'Messages' &&
            <Panel title="Messages" desc="Private real-time messaging is the next backend feature to connect.">
              <div className="empty-illustration">💬</div>
              <p>Your conversations will appear here after the messaging database policies and conversation creation workflow are configured.</p>
              <button className="primary" onClick={() => setTab('Friends')}>Find friends</button>
            </Panel>
          }

          {tab === 'Stories' &&
            <Panel title="Stories" desc="Stories disappear after 24 hours.">
              <button className="primary" onClick={() => { setCreateKind('Story'); setShowCreate(true); }}>
                <Plus size={16} /> Add story
              </button>
              <div className="story-grid">
                {stories.map(story =>
                  <div className="story-preview" key={story.id}>
                    {story.media_url && <img src={story.media_url} alt="Story" />}
                    <b>{story.profiles?.full_name || 'Member'}</b>
                    <p>{story.body}</p>
                  </div>
                )}
              </div>
            </Panel>
          }

          {tab === 'Groups' &&
            <Panel title="Groups" desc="Find people who love what you love.">
              <button className="primary" onClick={() => { setCreateKind('Group'); setShowCreate(true); }}>
                <Plus size={16} /> Create group
              </button>
              <div className="entity-list">
                {groups.map(group =>
                  <div className="entity-row" key={group.id}>
                    <div className="entity-icon">♧</div>
                    <div><b>{group.name}</b><span>{group.description || 'YouChat group'}</span></div>
                    <button className="outline" onClick={() => joinGroup(group)}>Join</button>
                  </div>
                )}
                {!groups.length && <p>No groups yet. Create the first one.</p>}
              </div>
            </Panel>
          }

          {tab === 'Pages' &&
            <Panel title="Pages" desc="Follow creators and communities.">
              <button className="primary" onClick={() => { setCreateKind('Page'); setShowCreate(true); }}>
                <Plus size={16} /> Create page
              </button>
              <div className="entity-list">
                {pages.map(page =>
                  <div className="entity-row" key={page.id}>
                    <div className="entity-icon">▣</div>
                    <div><b>{page.name}</b><span>{page.description || 'YouChat page'}</span></div>
                    <button className="outline" onClick={() => followPage(page)}>Follow</button>
                  </div>
                )}
                {!pages.length && <p>No pages yet. Create the first one.</p>}
              </div>
            </Panel>
          }

          {tab === 'Notifications' &&
            <Panel title="Notifications" desc="Updates about your community.">
              <div className="entity-list">
                {notifications.map(item =>
                  <button className="entity-row notification-row" key={item.id} onClick={() => markNotificationRead(item)}>
                    <div className="notif-icon">🔔</div>
                    <div>
                      <b>{item.body || item.kind}</b>
                      <span>{new Date(item.created_at).toLocaleString()}</span>
                    </div>
                    {!item.read_at && <i className="unread" />}
                  </button>
                )}
                {!notifications.length && <p>You have no notifications yet.</p>}
              </div>
            </Panel>
          }

          {tab === 'Saved' &&
            <Panel title="Saved posts" desc="Saved posts will be available when the saved-post feature is connected.">
              <div className="empty-illustration">🔖</div>
              <p>Your saved posts will show up here.</p>
            </Panel>
          }

          {tab === 'Settings' &&
            <Panel title="Settings" desc="Manage your account and preferences.">
              <div className="settings-row">
                <div><b>Account details</b><span>{user.email}</span></div>
                <button className="outline" onClick={() => setShowProfile(true)}>Edit profile</button>
              </div>
              <div className="settings-row">
                <div><b>Appearance</b><span>Light or dark mode</span></div>
                <button className="outline" onClick={() => setDark(!dark)}>{dark ? 'Light mode' : 'Dark mode'}</button>
              </div>
              <div className="settings-row">
                <div><b>Verification</b><span>Apply for an official badge</span></div>
                <button className="outline" onClick={() => setShowVerify(true)}>Apply</button>
              </div>
              <div className="settings-row">
                <div><b>Password</b><span>Request a password reset email</span></div>
                <button className="outline" onClick={async () => {
                  const { error } = await supabase.auth.resetPasswordForEmail(user.email, { redirectTo: window.location.origin });
                  flash(error?.message || 'Password reset email sent.');
                }}>Reset password</button>
              </div>
              <div className="settings-row">
                <div><b>Sign out</b><span>Sign out of this device</span></div>
                <button className="outline" onClick={signOut}>Sign out</button>
              </div>
            </Panel>
          }
        </main>

        <aside className="rightbar">
          <div className="right-card">
            <div className="right-title"><h3>Your profile</h3></div>
            <div className="suggestion">
              <Avatar profile={profile} />
              <div><b>{profile?.full_name}</b><span>@{profile?.username}</span></div>
              <button onClick={() => setShowProfile(true)}><Edit size={17} /></button>
            </div>
            <p>{profile?.bio || 'Add a bio to tell people about yourself.'}</p>
          </div>

          <div className="right-card trend-card">
            <h3>Explore YouChat</h3>
            <div className="trend"><b>Groups</b><button className="text-btn" onClick={() => setTab('Groups')}>Explore</button></div>
            <div className="trend"><b>Pages</b><button className="text-btn" onClick={() => setTab('Pages')}>Explore</button></div>
            <div className="trend"><b>Friends</b><button className="text-btn" onClick={() => setTab('Friends')}>Explore</button></div>
          </div>

          <div className="right-footer">About · Privacy · Terms · Help<br />© 2026 YouChat</div>
        </aside>
      </div>

      {notice && <Toast message={notice} close={() => setNotice('')} />}

      {showCreate &&
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={event => event.stopPropagation()}>
            <div className="modal-head">
              <h2>{createKind === 'Post' ? 'Create a post' : createKind === 'Story' ? 'Create a story' : `Create ${createKind.toLowerCase()}`}</h2>
              <button className="icon-btn" onClick={() => setShowCreate(false)}><X /></button>
            </div>

            {(createKind === 'Post' || createKind === 'Story') ?
              <>
                <div className="modal-user"><Avatar profile={profile} /><b>{profile?.full_name || 'You'}</b></div>
                <textarea autoFocus value={postText} onChange={e => setPostText(e.target.value)} placeholder="What's on your mind?" />
                {selectedImage && <p>Selected image: {selectedImage.name}</p>}
                <label className="attach-row">
                  <span>Add a photo</span>
                  <input type="file" accept="image/*" onChange={e => setSelectedImage(e.target.files?.[0] || null)} />
                  <ImageIcon />
                </label>
                <button className="primary wide" disabled={busy} onClick={createKind === 'Post' ? publishPost : createStory}>
                  {busy ? 'Publishing…' : createKind === 'Post' ? 'Publish post' : 'Share story'}
                </button>
              </>
              :
              <>
                <label className="modal-label">{createKind} name
                  <input value={entityName} onChange={e => setEntityName(e.target.value)} placeholder={`Enter ${createKind.toLowerCase()} name`} />
                </label>
                <label className="modal-label">Description
                  <textarea value={entityDescription} onChange={e => setEntityDescription(e.target.value)} placeholder="Describe your community…" />
                </label>
                <button className="primary wide" onClick={createEntity}>Create {createKind}</button>
              </>
            }
          </div>
        </div>
      }

      {showProfile &&
        <div className="modal-backdrop" onClick={() => setShowProfile(false)}>
          <div className="modal" onClick={event => event.stopPropagation()}>
            <div className="modal-head">
              <h2>Edit profile</h2>
              <button className="icon-btn" onClick={() => setShowProfile(false)}><X /></button>
            </div>
            <form onSubmit={saveProfile}>
              <label className="modal-label">Full name
                <input value={profileName} onChange={e => setProfileName(e.target.value)} required />
              </label>
              <label className="modal-label">Username
                <input value={profileUsername} onChange={e => setProfileUsername(e.target.value)} required />
              </label>
              <label className="modal-label">Bio
                <textarea value={profileBio} onChange={e => setProfileBio(e.target.value)} maxLength={250} placeholder="Tell people about yourself" />
              </label>
              <label className="modal-label">Profile photo
                <input type="file" accept="image/*" onChange={e => setAvatarFile(e.target.files?.[0] || null)} />
              </label>
              <label className="modal-label">Cover photo
                <input type="file" accept="image/*" onChange={e => setCoverFile(e.target.files?.[0] || null)} />
              </label>
              <button className="primary wide" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
            </form>
          </div>
        </div>
      }

      {showVerify &&
        <div className="modal-backdrop" onClick={() => setShowVerify(false)}>
          <div className="modal" onClick={event => event.stopPropagation()}>
            <div className="modal-head">
              <h2><ShieldCheck className="verified" /> Request verification</h2>
              <button className="icon-btn" onClick={() => setShowVerify(false)}><X /></button>
            </div>
            <p className="muted">Explain why your account should receive a verified badge. Approval is not guaranteed.</p>
            <label className="modal-label">Reason
              <textarea value={verifyReason} onChange={e => setVerifyReason(e.target.value)} required placeholder="Tell us about your public profile…" />
            </label>
            <label className="modal-label">Website or public profile links
              <input value={verifyLinks} onChange={e => setVerifyLinks(e.target.value)} placeholder="https://…" />
            </label>
            <div className="notice">Do not upload passwords, payment information or identity documents here.</div>
            <button className="primary wide" onClick={submitVerification} disabled={!verifyReason.trim()}>Submit request</button>
          </div>
        </div>
      }

      {commentPost &&
        <div className="modal-backdrop" onClick={() => setCommentPost(null)}>
          <div className="modal" onClick={event => event.stopPropagation()}>
            <div className="modal-head">
              <h2>Comments</h2>
              <button className="icon-btn" onClick={() => setCommentPost(null)}><X /></button>
            </div>
            <div className="comment-list">
              {comments.map(comment =>
                <div className="entity-row" key={comment.id}>
                  <Avatar profile={comment.profiles} />
                  <div><b>{comment.profiles?.full_name || 'Member'}</b><span>{comment.body}</span></div>
                </div>
              )}
              {!comments.length && <p>No comments yet. Start the conversation.</p>}
            </div>
            <form className="chat-compose" onSubmit={addComment}>
              <input value={commentText} onChange={e => setCommentText(e.target.value)} placeholder="Write a comment…" />
              <button className="primary" disabled={!commentText.trim()}><Send size={17} /></button>
            </form>
          </div>
        </div>
      }
    </div>
  );
}

function Avatar({ profile, big = false }) {
  const name = profile?.full_name || 'U';
  return profile?.avatar_url
    ? <img className={`avatar ${big ? 'big' : ''}`} src={profile.avatar_url} alt={name} />
    : <div className={`avatar ${big ? 'big' : ''}`}>{name[0]?.toUpperCase() || 'U'}</div>;
}

function Toast({ message, close }) {
  return <div className="toast" onClick={close}>{message}<button><X size={15} /></button></div>;
}

function Panel({ title, desc, children }) {
  return (
    <section className="panel">
      <div className="section-head"><div><h3>{title}</h3><p>{desc}</p></div></div>
      {children}
    </section>
  );
}

function InstallAppButton() {
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(
    () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
  );

  useEffect(() => {
    const before = event => {
      event.preventDefault();
      setPrompt(event);
    };
    const done = () => {
      setInstalled(true);
      setPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', before);
    window.addEventListener('appinstalled', done);
    return () => {
      window.removeEventListener('beforeinstallprompt', before);
      window.removeEventListener('appinstalled', done);
    };
  }, []);

  if (installed) return null;

  return (
    <button className="install-app-btn" onClick={async () => {
      if (prompt) {
        prompt.prompt();
        const result = await prompt.userChoice;
        if (result.outcome === 'accepted') setInstalled(true);
        setPrompt(null);
      } else {
        alert('Open your browser menu and choose Install app or Add to Home screen.');
      }
    }}>
      <Plus size={15} /> Install app
    </button>
  );
}
