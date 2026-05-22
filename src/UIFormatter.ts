import { COLORS, CONFIG } from './config';

export class UIFormatter {
    static colors = COLORS;

    private static color(value: string, colorCode: string): string {
        if (!CONFIG.COLOR_OUTPUT || !process.stdout.isTTY) {
            return value;
        }

        return `${colorCode}${value}${COLORS.RESET}`;
    }

    static header(title: string): void {
        const width = Math.max(56, title.length + 8);
        const line = '='.repeat(width);
        const padding = Math.floor((width - title.length) / 2);
        const rightPadding = width - padding - title.length;

        console.log();
        console.log(this.color(`+${line}+`, COLORS.CYAN));
        console.log(this.color(`|${' '.repeat(width)}|`, COLORS.CYAN));
        console.log(this.color(`|${' '.repeat(padding)}${title}${' '.repeat(rightPadding)}|`, COLORS.CYAN));
        console.log(this.color(`|${' '.repeat(width)}|`, COLORS.CYAN));
        console.log(this.color(`+${line}+`, COLORS.CYAN));
        console.log();
    }

    static section(title: string): void {
        console.log();
        console.log(this.color(`[ ${title} ]`, COLORS.BLUE));
    }

    static endSection(): void {
        console.log(this.color('-'.repeat(56), COLORS.BLUE));
    }

    static menuItem(number: string, text: string, description?: string): void {
        const index = this.color(`${number}.`, COLORS.CYAN);
        const desc = description ? ` ${this.color(`- ${description}`, COLORS.DIM)}` : '';
        console.log(`  ${index} ${text}${desc}`);
    }

    static box(text: string, color: string = COLORS.CYAN): void {
        const lines = text.split('\n');
        const maxLen = Math.max(...lines.map(line => this.visibleLength(line)));

        console.log(this.color(`+${'-'.repeat(maxLen + 2)}+`, color));
        for (const line of lines) {
            const padding = maxLen - this.visibleLength(line);
            console.log(`${this.color('|', color)} ${line}${' '.repeat(padding)} ${this.color('|', color)}`);
        }
        console.log(this.color(`+${'-'.repeat(maxLen + 2)}+`, color));
    }

    static separator(): void {
        console.log(this.color('-'.repeat(56), COLORS.BLUE));
    }

    static space(lines: number = 1): void {
        for (let i = 0; i < lines; i++) {
            console.log();
        }
    }

    static loading(message: string): () => void {
        const frames = ['-', '\\', '|', '/'];
        let frame = 0;
        const interval = setInterval(() => {
            process.stdout.write(`\r${this.color(frames[frame], COLORS.CYAN)} ${message}`);
            frame = (frame + 1) % frames.length;
        }, 80);

        return () => {
            clearInterval(interval);
            process.stdout.write(`\r${' '.repeat(message.length + 4)}\r`);
        };
    }

    static table(rows: string[][]): void {
        if (rows.length === 0) {
            return;
        }

        const colWidths = rows[0].map((_, index) =>
            Math.max(...rows.map(row => this.visibleLength(row[index] || '')))
        );

        rows.forEach((row, rowIndex) => {
            const formattedRow = row.map((cell, cellIndex) => {
                const padding = colWidths[cellIndex] - this.visibleLength(cell);
                return `${cell}${' '.repeat(padding)}`;
            }).join('  ');

            if (rowIndex === 0) {
                console.log(this.color(formattedRow, COLORS.CYAN));
                console.log(this.color(colWidths.map(width => '-'.repeat(width)).join('  '), COLORS.BLUE));
            } else {
                console.log(formattedRow);
            }
        });
    }

    private static visibleLength(value: string): number {
        return value.replace(/\x1b\[[0-9;]*m/g, '').length;
    }
}
