// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ContentPostView } from '../model/content-post.mapper';
import { NewsListFeed } from './news-list-feed';

afterEach(cleanup);

const post = (id: number): ContentPostView => ({
  id: String(id), slug: `bai-${id}`, title: `Bài ${id}`, excerpt: 'tóm tắt', postType: 'NEWS',
  categoryLabel: 'Tin tức', coverUrl: null, publishedLabel: '01/11/2026', readTimeLabel: null,
}) as unknown as ContentPostView;

const posts = Array.from({ length: 12 }, (_, index) => post(index + 1));

describe('NewsListFeed', () => {
  it('trang 1 (Tất cả): bài đầu là bài nổi bật, lưới còn 11 bài, có phân trang với link ?page=', () => {
    render(<NewsListFeed posts={posts} params={{ page: 1 }} totalPages={4} />);
    expect(screen.getAllByRole('heading', { level: 2 }).some((node) => node.textContent === 'Bài 1')).toBe(true);
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(11);
    expect(screen.getByRole('link', { name: 'Trang 2' }).getAttribute('href')).toBe('/news?page=2');
    expect(screen.getByRole('link', { name: 'Trang 1' }).getAttribute('aria-current')).toBe('page');
    expect(screen.queryByText('Xem thêm')).toBeNull();
  });

  it('trang 2 không có bài nổi bật; bộ lọc giữ type khi đổi trang và về trang 1 khi đổi loại', () => {
    render(<NewsListFeed posts={posts} params={{ page: 2, type: 'NEWS' }} totalPages={4} />);
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(12);
    expect(screen.getByRole('link', { name: 'Trang 3' }).getAttribute('href')).toBe('/news?type=NEWS&page=3');
    expect(screen.getByRole('link', { name: 'Tất cả' }).getAttribute('href')).toBe('/news');
    expect(screen.getByRole('link', { name: 'Tin tức' }).getAttribute('aria-current')).toBe('page');
  });

  it('chỉ một trang thì ẩn phân trang; lỗi API hiện khối lỗi với link thử lại', () => {
    const { rerender } = render(<NewsListFeed posts={posts.slice(0, 3)} params={{ page: 1 }} totalPages={1} />);
    expect(screen.queryByRole('navigation', { name: 'Phân trang bài viết' })).toBeNull();
    rerender(<NewsListFeed posts={[]} params={{ page: 2, type: 'NEWS' }} totalPages={0} isError />);
    expect(screen.getByRole('alert').textContent).toContain('Không tải được bài viết');
    expect(screen.getByRole('link', { name: 'Thử lại' }).getAttribute('href')).toBe('/news?type=NEWS&page=2');
  });
});
