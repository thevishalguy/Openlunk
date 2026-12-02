import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './session';
import { Layout } from './ui';
import { AuthPage } from './pages/AuthPage';
import { FeedPage } from './pages/FeedPage';
import { PostEditor } from './pages/PostEditor';
import { MessagesPage } from './pages/MessagesPage';
import { WorkspacePage } from './pages/WorkspacePage';
import { ProfilePage } from './pages/ProfilePage';
import { InterviewRoom } from './pages/InterviewRoom';
import { NewMessagePage } from './pages/NewMessagePage';
import { ScheduleInterviewPage } from './pages/ScheduleInterviewPage';
import './styles.css';
function AppRoutes() { const { user, loading } = useAuth(); if (loading) return <div className="p-8">Loading OpenLunk…</div>; return <Routes><Route path="/auth" element={user ? <Navigate to="/" /> : <AuthPage />} /><Route element={<Layout />}><Route path="/" element={<Navigate to="/feed" />} /><Route path="/feed" element={user ? <FeedPage /> : <Navigate to="/auth" />} /><Route path="/posts/new" element={user ? <PostEditor /> : <Navigate to="/auth" />} /><Route path="/posts/:id/edit" element={user ? <PostEditor /> : <Navigate to="/auth" />} /><Route path="/messages" element={user ? <MessagesPage /> : <Navigate to="/auth" />} /><Route path="/messages/new" element={user?.role === 'COMPANY' ? <NewMessagePage /> : <Navigate to="/messages" />} /><Route path="/company/interviews/new" element={user?.role === 'COMPANY' ? <ScheduleInterviewPage /> : <Navigate to="/workspace" />} /><Route path="/workspace" element={user ? <WorkspacePage /> : <Navigate to="/auth" />} /><Route path="/profiles/:id" element={<ProfilePage />} /></Route><Route path="/interviews/:id" element={user ? <InterviewRoom /> : <Navigate to="/auth" />} /><Route path="*" element={<Navigate to="/" />} /></Routes>; }
createRoot(document.getElementById('root')!).render(<React.StrictMode><BrowserRouter><AuthProvider><AppRoutes /></AuthProvider></BrowserRouter></React.StrictMode>);

