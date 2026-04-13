import { extendTheme, ThemeConfig } from '@chakra-ui/react';

const config: ThemeConfig = {
    initialColorMode: 'dark',
    useSystemColorMode: false,
};

const theme = extendTheme({
    config,
    colors: {
        brand: {
            50: '#E0F7FA',   // Light Cyan
            100: '#B2EBF2',
            200: '#80DEEA',
            300: '#4DD0E1',
            400: '#26C6DA',
            500: '#00BCD4',  // Cyan Primary
            600: '#00ACC1',
            700: '#0097A7',
            800: '#00838F',
            900: '#006064',
        },
        accent: {
            500: '#D500F9', // Neon Purple
        },
        surface: {
            glass: 'rgba(255, 255, 255, 0.05)',
            glassHover: 'rgba(255, 255, 255, 0.1)',
        }
    },
    styles: {
        global: (props: any) => ({
            body: {
                bg: 'gray.900',
                color: 'whiteAlpha.900',
                backgroundImage: 'radial-gradient(circle at 50% 0%, #1a202c 0%, #000000 100%)',
                minHeight: '100vh',
            },
        }),
    },
    components: {
        Button: {
            baseStyle: {
                fontWeight: 'bold',
                borderRadius: 'lg',
            },
            variants: {
                solid: (props: any) => ({
                    bg: props.colorMode === 'dark' ? 'brand.500' : 'brand.500',
                    color: 'white',
                    _hover: {
                        bg: 'brand.400',
                        boxShadow: '0 0 15px rgba(0, 188, 212, 0.5)', // Glow effect
                        transform: 'translateY(-1px)',
                    },
                    _active: {
                        transform: 'translateY(1px)',
                    },
                }),
                glass: {
                    bg: 'whiteAlpha.100',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid',
                    borderColor: 'whiteAlpha.200',
                    color: 'whiteAlpha.900',
                    _hover: {
                        bg: 'whiteAlpha.200',
                    },
                },
            },
        },
        Card: {
            baseStyle: {
                container: {
                    bg: 'whiteAlpha.50',
                    backdropFilter: 'blur(16px)',
                    border: '1px solid',
                    borderColor: 'whiteAlpha.200',
                    borderRadius: 'xl',
                    boxShadow: 'dark-lg',
                },
            },
        },
        Input: {
            variants: {
                filled: {
                    field: {
                        bg: 'whiteAlpha.50',
                        border: '1px solid',
                        borderColor: 'whiteAlpha.100',
                        _hover: {
                            bg: 'whiteAlpha.100',
                        },
                        _focus: {
                            bg: 'whiteAlpha.100',
                            borderColor: 'brand.400',
                            boxShadow: '0 0 0 1px #26C6DA',
                        },
                    },
                },
            },
            defaultProps: {
                variant: 'filled',
            },
        },
    },
});

export default theme;
