<?php
declare(strict_types=1);

if (!defined('ARJEN_API_ENTRY') && !defined('ARJEN_WEB_ENTRY')) {
    http_response_code(403);
    exit('Forbidden');
}

function arjen_card_themes(): array
{
    return [
        // Corporate & Executive
        'classic-blue' => ['id' => 'classic-blue', 'name' => 'ArJen Blue', 'category' => 'Corporate', 'accentColor' => '#0054A6', 'headerGradient' => 'linear-gradient(135deg, #0054A6 0%, #0D6EFD 100%)'],
        'deep-navy' => ['id' => 'deep-navy', 'name' => 'Executive Navy', 'category' => 'Corporate', 'accentColor' => '#002B5C', 'headerGradient' => 'linear-gradient(135deg, #001B3A 0%, #003876 100%)'],
        'emerald-corporate' => ['id' => 'emerald-corporate', 'name' => 'Emerald Teal', 'category' => 'Corporate', 'accentColor' => '#0F766E', 'headerGradient' => 'linear-gradient(135deg, #0F5E59 0%, #0F766E 100%)'],
        'slate-minimal' => ['id' => 'slate-minimal', 'name' => 'Obsidian Slate', 'category' => 'Corporate', 'accentColor' => '#1E293B', 'headerGradient' => 'linear-gradient(135deg, #0F172A 0%, #334155 100%)'],
        'burgundy-boardroom' => ['id' => 'burgundy-boardroom', 'name' => 'Burgundy Executive', 'category' => 'Corporate', 'accentColor' => '#881337', 'headerGradient' => 'linear-gradient(135deg, #4C0519 0%, #9F1239 100%)'],
        'graphite-gold' => ['id' => 'graphite-gold', 'name' => 'Graphite & Gold', 'category' => 'Corporate', 'accentColor' => '#B45309', 'headerGradient' => 'linear-gradient(135deg, #18181B 0%, #92400E 100%)'],

        // Seasons
        'spring-blossom' => ['id' => 'spring-blossom', 'name' => 'Spring Blossom', 'category' => 'Seasons', 'accentColor' => '#DB2777', 'headerGradient' => 'linear-gradient(135deg, #BE185D 0%, #F472B6 100%)'],
        'summer-lagoon' => ['id' => 'summer-lagoon', 'name' => 'Summer Lagoon', 'category' => 'Seasons', 'accentColor' => '#0284C7', 'headerGradient' => 'linear-gradient(135deg, #0369A1 0%, #06B6D4 100%)'],
        'golden-autumn' => ['id' => 'golden-autumn', 'name' => 'Golden Autumn', 'category' => 'Seasons', 'accentColor' => '#C2410C', 'headerGradient' => 'linear-gradient(135deg, #7C2D12 0%, #EA580C 100%)'],
        'winter-frost' => ['id' => 'winter-frost', 'name' => 'Winter Frost', 'category' => 'Seasons', 'accentColor' => '#1D4ED8', 'headerGradient' => 'linear-gradient(135deg, #1E3A8A 0%, #38BDF8 100%)'],
        'tropical-monsoon' => ['id' => 'tropical-monsoon', 'name' => 'Tropical Mint', 'category' => 'Seasons', 'accentColor' => '#059669', 'headerGradient' => 'linear-gradient(135deg, #065F46 0%, #10B981 100%)'],
        'cherry-sakura' => ['id' => 'cherry-sakura', 'name' => 'Cherry Sakura', 'category' => 'Seasons', 'accentColor' => '#BE185D', 'headerGradient' => 'linear-gradient(135deg, #831843 0%, #EC4899 100%)'],

        // Celebrations & Holidays
        'holiday-crimson' => ['id' => 'holiday-crimson', 'name' => 'Holiday Crimson', 'category' => 'Celebrations', 'accentColor' => '#B91C1C', 'headerGradient' => 'linear-gradient(135deg, #7F1D1D 0%, #DC2626 100%)'],
        'festive-pine' => ['id' => 'festive-pine', 'name' => 'Festive Pine', 'category' => 'Celebrations', 'accentColor' => '#15803D', 'headerGradient' => 'linear-gradient(135deg, #14532D 0%, #16A34A 100%)'],
        'new-year-champagne' => ['id' => 'new-year-champagne', 'name' => 'New Year Gold', 'category' => 'Celebrations', 'accentColor' => '#A16207', 'headerGradient' => 'linear-gradient(135deg, #1C1917 0%, #CA8A04 100%)'],
        'valentine-rose' => ['id' => 'valentine-rose', 'name' => 'Valentine Rose', 'category' => 'Celebrations', 'accentColor' => '#E11D48', 'headerGradient' => 'linear-gradient(135deg, #881337 0%, #F43F5E 100%)'],
        'halloween-ember' => ['id' => 'halloween-ember', 'name' => 'Halloween Ember', 'category' => 'Celebrations', 'accentColor' => '#EA580C', 'headerGradient' => 'linear-gradient(135deg, #1E1B4B 0%, #EA580C 100%)'],
        'lunar-lantern' => ['id' => 'lunar-lantern', 'name' => 'Lunar Lantern', 'category' => 'Celebrations', 'accentColor' => '#DC2626', 'headerGradient' => 'linear-gradient(135deg, #7F1D1D 0%, #D97706 100%)'],
        'pride-prism' => ['id' => 'pride-prism', 'name' => 'Prism Celebration', 'category' => 'Celebrations', 'accentColor' => '#7C3AED', 'headerGradient' => 'linear-gradient(135deg, #E11D48 0%, #7C3AED 50%, #0284C7 100%)'],
        'fiesta-sunburst' => ['id' => 'fiesta-sunburst', 'name' => 'Fiesta Sunburst', 'category' => 'Celebrations', 'accentColor' => '#D97706', 'headerGradient' => 'linear-gradient(135deg, #C2410C 0%, #F59E0B 100%)'],

        // Events & Milestones
        'summit-stage' => ['id' => 'summit-stage', 'name' => 'Summit Stage', 'category' => 'Events', 'accentColor' => '#4F46E5', 'headerGradient' => 'linear-gradient(135deg, #1E1B4B 0%, #4F46E5 100%)'],
        'wedding-sage' => ['id' => 'wedding-sage', 'name' => 'Wedding Sage', 'category' => 'Events', 'accentColor' => '#047857', 'headerGradient' => 'linear-gradient(135deg, #064E3B 0%, #34D399 100%)'],
        'gala-royal' => ['id' => 'gala-royal', 'name' => 'Royal Gala', 'category' => 'Events', 'accentColor' => '#6D28D9', 'headerGradient' => 'linear-gradient(135deg, #2E1065 0%, #7C3AED 100%)'],
        'launch-spotlight' => ['id' => 'launch-spotlight', 'name' => 'Launch Spotlight', 'category' => 'Events', 'accentColor' => '#2563EB', 'headerGradient' => 'linear-gradient(135deg, #0F172A 0%, #2563EB 100%)'],
        'anniversary-bronze' => ['id' => 'anniversary-bronze', 'name' => 'Anniversary Bronze', 'category' => 'Events', 'accentColor' => '#92400E', 'headerGradient' => 'linear-gradient(135deg, #451A03 0%, #B45309 100%)'],

        // Trendy & Modern
        'cyber-neon' => ['id' => 'cyber-neon', 'name' => 'Cyber Synthwave', 'category' => 'Trendy', 'accentColor' => '#C026D3', 'headerGradient' => 'linear-gradient(135deg, #3B0764 0%, #DB2777 100%)'],
        'aurora-borealis' => ['id' => 'aurora-borealis', 'name' => 'Aurora Borealis', 'category' => 'Trendy', 'accentColor' => '#0D9488', 'headerGradient' => 'linear-gradient(135deg, #0F172A 0%, #0D9488 55%, #6366F1 100%)'],
        'sunset-terracotta' => ['id' => 'sunset-terracotta', 'name' => 'Sunset Terracotta', 'category' => 'Trendy', 'accentColor' => '#E11D48', 'headerGradient' => 'linear-gradient(135deg, #7C2D12 0%, #E11D48 100%)'],
        'midnight-matrix' => ['id' => 'midnight-matrix', 'name' => 'Midnight Matrix', 'category' => 'Trendy', 'accentColor' => '#16A34A', 'headerGradient' => 'linear-gradient(135deg, #052E16 0%, #15803D 100%)'],
        'lavender-mist' => ['id' => 'lavender-mist', 'name' => 'Lavender Cloud', 'category' => 'Trendy', 'accentColor' => '#6366F1', 'headerGradient' => 'linear-gradient(135deg, #312E81 0%, #818CF8 100%)'],
    ];
}

function arjen_valid_card_themes(): array
{
    return array_keys(arjen_card_themes());
}

function arjen_theme_default_accent(string $theme): string
{
    $themes = arjen_card_themes();
    return $themes[$theme]['accentColor'] ?? '#0054A6';
}

function arjen_banner_animations(): array
{
    return [
        ['id' => 'slice-kenburns', 'name' => 'Slice Cascade', 'category' => 'Corporate', 'description' => 'Vertical slice reveal with Ken Burns drift'],
        ['id' => 'zoom-pan', 'name' => 'Cinematic Pan', 'category' => 'Corporate', 'description' => 'Smooth slow zoom and diagonal glide'],
        ['id' => 'matrix-rain', 'name' => 'Digital Pulse', 'category' => 'Corporate', 'description' => 'Vertical light data streams & glowing nodes'],
        ['id' => 'wave-ripple', 'name' => 'Silk Wave', 'category' => 'Trendy', 'description' => 'Fluid ribbon wave shimmer and light gleam'],
        ['id' => 'parallax-glow', 'name' => 'Parallax Glow', 'category' => 'Trendy', 'description' => 'Interactive tilt with moving radial highlight'],
        ['id' => 'aurora-ribbons', 'name' => 'Aurora Curtains', 'category' => 'Trendy', 'description' => 'Northern lights glowing ribbon waves'],
        ['id' => 'starfield-warp', 'name' => 'Cosmic Starfield', 'category' => 'Trendy', 'description' => 'Twinkling deep-space stars and gentle drift'],
        ['id' => 'neon-grid', 'name' => 'Retro Cyber Grid', 'category' => 'Trendy', 'description' => 'Perspective synthwave horizon and laser sweep'],
        ['id' => 'curtain-split', 'name' => 'Curtain Split', 'category' => 'Events', 'description' => 'Center-outward split unveil with soft float'],
        ['id' => 'bokeh-lights', 'name' => 'Gala Bokeh', 'category' => 'Events', 'description' => 'Dreamy stage light orbs drifting smoothly'],
        ['id' => 'confetti-burst', 'name' => 'Festive Confetti', 'category' => 'Celebrations', 'description' => 'Drifting metallic celebration ribbons'],
        ['id' => 'fireworks-spark', 'name' => 'Festival Sparks', 'category' => 'Celebrations', 'description' => 'Rising spark trails and celebration bursts'],
        ['id' => 'snowfall-drift', 'name' => 'Winter Snowfall', 'category' => 'Seasons', 'description' => 'Layered soft snowflakes with gentle wind sway'],
        ['id' => 'sakura-petals', 'name' => 'Sakura Petals', 'category' => 'Seasons', 'description' => 'Floating spring petals tumbling in the breeze'],
        ['id' => 'autumn-leaves', 'name' => 'Autumn Drift', 'category' => 'Seasons', 'description' => 'Warm golden leaves & embers floating past'],
    ];
}

function arjen_valid_banner_animations(): array
{
    return array_column(arjen_banner_animations(), 'id');
}
