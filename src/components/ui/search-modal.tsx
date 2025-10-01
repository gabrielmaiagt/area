

import React from 'react';
import { useRouter } from 'next/navigation';
import {
	Modal,
	ModalContent,
	ModalTitle,
	ModalTrigger,
} from '@/components/ui/modal';
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from '@/components/ui/command';
import { LucideIcon, SearchIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './button';

export type CommandItem = {
	id: string;
	title: string;
	description: string;
	category: string;
	icon?: LucideIcon;
	shortcut?: string;
};

type SearchModalProps = {
	children: React.ReactNode;
	data: CommandItem[];
};


export function SearchModal({ children, data }: SearchModalProps) {
	const [open, setOpen] = React.useState(false);
	const [query, setQuery] = React.useState('');
    const router = useRouter();

	React.useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
				e.preventDefault();
				setOpen((open) => !open);
			}
		};
		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, []);
    
    const handleSelect = (path: string) => {
        router.push(path);
        setOpen(false);
    }

    const handleSearchSubmit = (e: React.FormEvent | React.KeyboardEvent) => {
        e.preventDefault();
        if (query.trim()) {
            router.push(`/pesquisa?q=${encodeURIComponent(query.trim())}`);
            setOpen(false);
        }
    }

	return (
		<Modal open={open} onOpenChange={setOpen}>
			<ModalTrigger asChild>{children}</ModalTrigger>
			<ModalContent className="p-0 max-w-2xl shadow-lg">
				<Command shouldFilter={false} className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground">
					<ModalTitle className="sr-only">Pesquisar no site</ModalTitle>
                    <form onSubmit={handleSearchSubmit}>
					    <CommandInput
						    placeholder="Pesquisar..."
						    value={query}
						    onValueChange={setQuery}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleSearchSubmit(e);
                                }
                            }}
					    />
                    </form>
					<CommandList>
						<CommandEmpty className="flex min-h-[280px] flex-col items-center justify-center p-6">
							<SearchIcon className="text-muted-foreground mb-4 size-8" />
                            <p className="text-muted-foreground text-center">
								Pressione Enter para buscar por "{query}"
							</p>
						</CommandEmpty>
                        <CommandGroup heading="Sugestões">
							{data.map((item) => {
                                const Icon = item.icon;
								return (
									<CommandItem
										key={item.id}
										className="flex cursor-pointer items-center justify-between gap-3"
										value={item.title}
										onSelect={() => handleSelect(item.id)}
									>
                                        <div className='flex items-center gap-3'>
										    {Icon && <Icon className="size-5 text-muted-foreground" />}
                                            <div className="flex flex-col">
                                                <p className="max-w-[250px] truncate text-sm font-medium">
                                                    {item.title}
                                                </p>
                                            </div>
                                        </div>
										<p className="text-muted-foreground ml-auto text-xs">
											{item.category}
										</p>
									</CommandItem>
								);
							})}
						</CommandGroup>
					</CommandList>
				</Command>
			</ModalContent>
		</Modal>
	);
}
