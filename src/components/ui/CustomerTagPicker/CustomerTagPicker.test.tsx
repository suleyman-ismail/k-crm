import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_CUSTOMER_TAGS } from '@/domain/constants';
import { CustomerTagChips, CustomerTagPicker } from './CustomerTagPicker';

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
});
