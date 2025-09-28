import React from 'react';
import { useRouter } from 'next/navigation';
import {
	Modal,
	ModalContent,
	ModalTitle,
	ModalTrigger,
} from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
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

	return (
		<Modal open={open} onOpenChange={setOpen}>
			<ModalTrigger asChild>{children}</ModalTrigger>
			<ModalContent className="p-1 max-w-2xl">
				<ModalTitle className="sr-only">Search</ModalTitle>
				<Command className="bg-background md:bg-card rounded-md md:border">
					<CommandInput
						className={cn(
							'placeholder:text-muted-foreground flex h-12 w-full rounded-md bg-transparent py-3 text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50',
						)}
						placeholder="Pesquisar..."
						value={query}
						onValueChange={setQuery}
					/>
					<CommandList className="max-h-[380px] min-h-[380px] px-2 md:px-0">
						<CommandEmpty className="flex min-h-[280px] flex-col items-center justify-center">
							<SearchIcon className="text-muted-foreground mb-2 size-6" />
							<p className="text-muted-foreground mb-1 text-xs">
								Nenhum resultado encontrado para "{query}"
							</p>
							<Button onClick={() => setQuery('')} variant="ghost">
								Limpar busca
							</Button>
						</CommandEmpty>
                        <CommandGroup heading="Sugestões">
							{data.map((item, i) => {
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
