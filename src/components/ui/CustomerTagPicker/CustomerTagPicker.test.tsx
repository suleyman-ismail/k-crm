import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_CUSTOMER_TAGS } from '@/domain/constants';
import {
  CustomerTagChips,
  CustomerTagContextMenu,
  CustomerTagPicker,
} from './CustomerTagPicker';

describe('CustomerTagChips & CustomerTagPicker', () => {
  it('renders colored chips with +N overflow count when maxVisible is exceeded', () => {
    render(
      <CustomerTagChips
        tagIds={['tag_flatpack', 'tag_lgs', 'tag_panel', 'tag_urgent']}
        catalog={DEFAULT_CUSTOMER_TAGS}
        maxVisible={2}
      />,
    );

    expect(screen.getByText('Flat-Pack Konteyner')).toBeInTheDocument();
    expect(screen.getByText('LGS Çelik Yapı')).toBeInTheDocument();
    expect(screen.queryByText('Duvar Paneli')).not.toBeInTheDocument();
    expect(screen.getByText('+2')).toBeInTheDocument();
  });

  it('toggles existing tags and creates + auto-attaches a new custom colored tag', async () => {
    const onChangeTags = vi.fn();
    const onCreateTag = vi.fn().mockResolvedValue({
      id: 'tag_custom_1',
      label: 'Özel Proje',
      color: 'purple',
    });

    render(
      <CustomerTagPicker
        selectedTagIds={['tag_flatpack']}
        catalog={DEFAULT_CUSTOMER_TAGS}
        writable
        onChangeTags={onChangeTags}
        onCreateTag={onCreateTag}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Müşteri etiketi ekle/i }));
    expect(screen.getByRole('dialog', { name: /Müşteri etiket seçici/i })).toBeInTheDocument();

    // Toggle an existing tag
    fireEvent.click(screen.getByRole('button', { name: 'Acil Teklif' }));
    expect(onChangeTags).toHaveBeenCalledWith(['tag_flatpack', 'tag_urgent']);

    // Create a new custom tag in purple
    fireEvent.click(screen.getByRole('radio', { name: 'Mor' }));
    fireEvent.change(screen.getByLabelText('Yeni etiket adı'), {
      target: { value: 'Özel Proje' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ekle' }));

    await waitFor(() => {
      expect(onCreateTag).toHaveBeenCalledWith('Özel Proje', 'purple');
      expect(onChangeTags).toHaveBeenCalledWith(['tag_flatpack', 'tag_custom_1']);
    });
  });

  it('requires two-step confirmation before deleting a tag from the shared catalog', () => {
    const onDeleteTag = vi.fn();
    render(
      <CustomerTagPicker
        selectedTagIds={[]}
        catalog={DEFAULT_CUSTOMER_TAGS}
        writable
        onChangeTags={vi.fn()}
        onCreateTag={vi.fn().mockResolvedValue(null)}
        onDeleteTag={onDeleteTag}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Müşteri etiketi ekle/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Acil Teklif etiketini katalogdan sil' }));
    expect(onDeleteTag).not.toHaveBeenCalled();

    // Cancel works
    fireEvent.click(screen.getByRole('button', { name: 'Silmeyi iptal et' }));
    expect(onDeleteTag).not.toHaveBeenCalled();

    // Confirm triggers deletion
    fireEvent.click(screen.getByRole('button', { name: 'Acil Teklif etiketini katalogdan sil' }));
    fireEvent.click(screen.getByRole('button', { name: 'Acil Teklif etiketini silmeyi onayla' }));
    expect(onDeleteTag).toHaveBeenCalledWith('tag_urgent');
  });

  it('shows a limit warning and blocks selecting more than 12 tags', () => {
    const bigCatalog = Array.from({ length: 14 }, (_, i) => ({
      id: `tag_${i + 1}`,
      label: `Etiket ${i + 1}`,
      color: 'orange' as const,
    }));
    const selected12 = bigCatalog.slice(0, 12).map((t) => t.id);
    const onChangeTags = vi.fn();

    render(
      <CustomerTagPicker
        selectedTagIds={selected12}
        catalog={bigCatalog}
        writable
        onChangeTags={onChangeTags}
        onCreateTag={vi.fn().mockResolvedValue(null)}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Müşteri etiketi ekle/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Etiket 13' }));

    expect(onChangeTags).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('en fazla 12 etiket');
  });

  it('ignores orphan tag IDs when styling the icon trigger button', () => {
    render(
      <CustomerTagPicker
        selectedTagIds={['deleted_orphan_tag']}
        catalog={DEFAULT_CUSTOMER_TAGS}
        writable
        triggerVariant="icon"
        onChangeTags={vi.fn()}
        onCreateTag={vi.fn().mockResolvedValue(null)}
      />,
    );

    const btn = screen.getByRole('button', { name: 'Müşteri etiketlerini düzenle' });
    expect(btn.className).not.toContain('bg-amber-50');
  });

  it('opens CustomerTagContextMenu for right-click / long-press, toggles tag, and closes on Escape', () => {
    const onChangeTags = vi.fn();
    const onClose = vi.fn();

    render(
      <CustomerTagContextMenu
        customerName="Kadnar Test GmbH"
        anchor={{ x: 180, y: 240 }}
        selectedTagIds={['tag_flatpack']}
        catalog={DEFAULT_CUSTOMER_TAGS}
        onChangeTags={onChangeTags}
        onCreateTag={vi.fn().mockResolvedValue(null)}
        onClose={onClose}
      />,
    );

    expect(
      screen.getByRole('dialog', { name: 'Kadnar Test GmbH etiketlerini düzenle' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Acil Teklif' }));
    expect(onChangeTags).toHaveBeenCalledWith(['tag_flatpack', 'tag_urgent']);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('supports pinning and selecting full-card color directly from CustomerTagContextMenu', () => {
    const onTogglePin = vi.fn();
    const onChangeCardColor = vi.fn();

    render(
      <CustomerTagContextMenu
        customerName="Kadnar Color GmbH"
        anchor={{ x: 160, y: 200 }}
        selectedTagIds={[]}
        catalog={DEFAULT_CUSTOMER_TAGS}
        cardColor="default"
        pinned={false}
        onChangeTags={vi.fn()}
        onChangeCardColor={onChangeCardColor}
        onTogglePin={onTogglePin}
        onCreateTag={vi.fn().mockResolvedValue(null)}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Başa Tuttur \(Küçük Kare\)/i }));
    expect(onTogglePin).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('radio', { name: 'Kart rengi: Zümrüt' }));
    expect(onChangeCardColor).toHaveBeenCalledWith('emerald');
  });

  it('ignores immediate backdrop click right after long-press open, and stops popover contextMenu/touchStart bubbling', () => {
    const onClose = vi.fn();
    render(
      <CustomerTagContextMenu
        customerName="Kadnar Mobile"
        anchor={{ x: 100, y: 200 }}
        selectedTagIds={[]}
        catalog={DEFAULT_CUSTOMER_TAGS}
        onChangeTags={vi.fn()}
        onCreateTag={vi.fn().mockResolvedValue(null)}
        onClose={onClose}
      />,
    );

    // Immediate synthetic click right after mount must NOT close (menu is portaled to document.body)
    const backdrop = screen.getByRole('dialog', { name: /Kadnar Mobile/i }).parentElement as HTMLElement;
    expect(backdrop.parentElement).toBe(document.body);
    fireEvent.click(backdrop);
    expect(onClose).not.toHaveBeenCalled();

    // Popover right-click and touchStart must not bubble to parent row
    const parentContextMenu = vi.fn();
    const parentTouchStart = vi.fn();
    render(
      <div onContextMenu={parentContextMenu} onTouchStart={parentTouchStart}>
        <CustomerTagPicker
          selectedTagIds={[]}
          catalog={DEFAULT_CUSTOMER_TAGS}
          writable
          onChangeTags={vi.fn()}
          onCreateTag={vi.fn().mockResolvedValue(null)}
        />
      </div>,
    );
    fireEvent.click(screen.getByRole('button', { name: /Müşteri etiketi ekle/i }));
    const input = screen.getAllByLabelText('Yeni etiket adı')[1];
    fireEvent.contextMenu(input);
    fireEvent.touchStart(input);
    expect(parentContextMenu).not.toHaveBeenCalled();
    expect(parentTouchStart).not.toHaveBeenCalled();
  });
});
