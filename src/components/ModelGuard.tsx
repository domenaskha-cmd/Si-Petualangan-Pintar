"use client";
import {Component, type ReactNode} from 'react';
import type {AvatarConfig} from '@/types/game';
import InlineAvatar from './InlineAvatar';
/** A graceful, already-in-the-page fallback even if WebGL initialization or
 * a lazy viewer chunk fails. The studio never depends on the 3D preview. */
export default class ModelGuard extends Component<{config:AvatarConfig;children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){if(!this.state.failed)return this.props.children;return <div className="preview-unavailable"><InlineAvatar id={this.props.config.avatarId} config={this.props.config} className="fallback-vector"/><p className="model-error-note">Mode vektor aktif. Karakter dan warna pilihanmu tetap tersedia.</p></div>;}
}
